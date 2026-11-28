import {
  _decorator, Canvas, Color, Component, EventMouse, EventTouch, game, Game, Graphics, ImageAsset,
  input, Input, Label, Layers, Node, ResolutionPolicy, resources, Sprite,
  SpriteFrame, TTFFont, UITransform, Vec3, view,
} from 'cc';
import {
  canPlace, canRemove, clear, clockOut, newBattle, place, removalCost, rules,
  startWave, tick, upgrade, waves, weapons,
} from './shared/battle.js';
import { cols, entrances, goal, key, paths, rows } from './shared/level-one.js';
import { EnemySpeechBubble } from './EnemySpeechBubble';

const width = 1120;
const height = 630;
const cell = 48;
const left = 56;
const top = 90;
const boardWidth = cols * cell;
const boardHeight = rows * cell;
const step = 1 / 60;
const weapon = weapons.stapler;
const officeProps = ['desk-single', 'desk-double', 'plant-single', 'planter-short',
  'planter-long', 'meeting-long', 'meeting-round', 'cabinet-short', 'cabinet-long'];
const actor = 'enemies/office-worker/';
const stapler = 'weapons/stapler/';
const cream = new Color(255, 239, 204);
const ink = new Color(25, 45, 43);
const gold = new Color(255, 210, 108);
const green = new Color(191, 230, 156, 110);
const red = new Color(249, 115, 93, 160);
const healthShadow = new Color(22, 20, 17, 135);
const healthTrack = new Color(55, 34, 30);
const healthBase = new Color(157, 43, 35);
const healthFill = new Color(236, 84, 69);
const healthGloss = new Color(255, 195, 159, 225);
const actionWidth = 90;
const actionHeight = 36;
const actionGap = 6;
const centerX = (x: number) => left + (x + .5) * cell;
const centerY = (y: number) => top + (y + .5) * cell;
const assets = [
  'carpet/weave-light-vertical', 'carpet/weave-dark-horizontal',
  'road/office-route-woven', 'lighting/window-sunlight',
  ...['n', 'e', 's', 'w'].map(name => 'road/arrow-' + name),
  ...officeProps.map(name => 'furniture/' + name),
  'props/entrance', 'props/goal',
  ...['walk-01', 'walk-02', 'walk-03', 'walk-04', 'hit-01', 'death-01', 'death-02', 'death-03'].map(name => actor + name),
  ...['idle-open', 'idle-dip', 'fire-windup', 'fire-release', 'fire-recover', 'projectile-staple'].map(name => stapler + name),
  ...['logo', 'alarm', 'coin', 'impact', 'mover', 'speech-body', 'speech-tail',
    'action-remove', 'action-upgrade'].map(name => 'hud/' + name),
  'glass-0-0', 'glass-0-1', 'glass-0-2', 'glass-1-0', 'glass-1-2',
];

type Point = { x: number; y: number };
type Bounds = { x: number; y: number; w: number; h: number };
type Entity = { art: string; x: number; y: number; w: number; h: number; anchor?: number; facing?: number; alpha?: number; angle?: number; object?: object };
type Control = Bounds & { action?: () => void };
type ObjectAction = 'remove' | 'upgrade';
const mouseId = -1;

@_decorator.ccclass('OfficeBattle')
export class OfficeBattle extends Component {
  private battle = newBattle();
  private selected: any = null;
  private drag: Point | null = null;
  private touchId: number | null = null;
  private paused = false;
  private elapsed = 0;
  private visualTime = 0;
  private ready = false;
  private root!: Node;
  private scenery!: Node;
  private groundInk!: Graphics;
  private actors!: Node;
  private worldInk!: Graphics;
  private worldLabels!: Node;
  private speechLayer!: Node;
  private controlsInk!: Graphics;
  private textLayer!: Node;
  private dragSprite!: Sprite;
  private frames = new Map<string, SpriteFrame>();
  private chineseFont: TTFFont | null = null;
  private numberFont: TTFFont | null = null;
  private actorPool: Sprite[] = [];
  private speechPool: EnemySpeechBubble[] = [];
  private labels: Record<string, Label> = {};
  private controls: Control[] = [];
  private actionSprites = new Map<ObjectAction, { icon: Sprite; coin: Sprite }>();
  private objectHits: Array<{ bounds: Bounds; object: object }> = [];
  private usedLabels = new Set<string>();

  async start() {
    view.setDesignResolutionSize(width, height, ResolutionPolicy.SHOW_ALL);
    this.root = this.child(this.node, 'OfficeBattle');
    this.root.getComponent(UITransform)!.setContentSize(width, height);
    this.scenery = this.child(this.root, '地面及道路');
    this.groundInk = this.child(this.root, '地面交互').addComponent(Graphics);
    this.actors = this.child(this.root, '纵深实体');
    this.worldInk = this.child(this.root, '战斗反馈').addComponent(Graphics);
    this.worldLabels = this.child(this.root, '场景文字');
    const frame = this.child(this.root, '外围玻璃');
    this.speechLayer = this.child(this.root, '敌人台词');
    this.controlsInk = this.child(this.root, '战斗界面').addComponent(Graphics);
    this.textLayer = this.child(this.root, '界面内容');
    this.dragSprite = this.sprite(this.root, '拖拽武器预览');
    this.dragSprite.node.active = false;
    this.label(this.textLayer, 'loading', '正在加载办公室…', width / 2, height / 2, 26);
    try {
      const artReady = Promise.all(assets.map(name => new Promise<void>((resolve, reject) => {
        resources.load('office/' + name, ImageAsset, (error, image) => {
          if (error) return reject(new Error(name + ': ' + error.message));
          if (this.isValid) this.frames.set(name, SpriteFrame.createWithImage(image));
          resolve();
        });
      })));
      const [, chineseFont, numberFont] = await Promise.all([
        artReady, this.loadFont('office-chinese'), this.loadFont('office-numbers'),
      ]);
      if (!this.isValid) return;
      this.chineseFont = chineseFont;
      this.numberFont = numberFont;
      const speech = this.frames.get('hud/speech-body')!;
      speech.insetLeft = speech.insetRight = 14;
      speech.insetTop = speech.insetBottom = 9;
      this.labels.loading.node.active = false;
      this.buildMap(frame);
      this.ready = true;
      this.render();
      input.on(Input.EventType.TOUCH_START, this.begin, this);
      input.on(Input.EventType.TOUCH_MOVE, this.move, this);
      input.on(Input.EventType.TOUCH_END, this.end, this);
      input.on(Input.EventType.TOUCH_CANCEL, this.cancel, this);
      input.on(Input.EventType.MOUSE_DOWN, this.mouseDown, this);
      input.on(Input.EventType.MOUSE_MOVE, this.mouseMove, this);
      input.on(Input.EventType.MOUSE_UP, this.mouseUp, this);
      game.on(Game.EVENT_HIDE, this.hide, this);
    } catch (error) {
      if (this.isValid) this.labels.loading.string = '办公室资源加载失败';
      console.error(error);
    }
  }

  private loadFont(name: string): Promise<TTFFont | null> {
    return new Promise(resolve => {
      resources.load('office/fonts/' + name, TTFFont, (error, font) => {
        if (error) console.warn('Unable to load game font ' + name, error);
        resolve(error ? null : font);
      });
    });
  }

  onDestroy() {
    input.off(Input.EventType.TOUCH_START, this.begin, this);
    input.off(Input.EventType.TOUCH_MOVE, this.move, this);
    input.off(Input.EventType.TOUCH_END, this.end, this);
    input.off(Input.EventType.TOUCH_CANCEL, this.cancel, this);
    input.off(Input.EventType.MOUSE_DOWN, this.mouseDown, this);
    input.off(Input.EventType.MOUSE_MOVE, this.mouseMove, this);
    input.off(Input.EventType.MOUSE_UP, this.mouseUp, this);
    game.off(Game.EVENT_HIDE, this.hide, this);
  }

  update(dt: number) {
    if (!this.ready) return;
    if (!this.paused) {
      const delta = Math.min(dt, .1);
      this.visualTime += delta;
      this.elapsed += delta;
      while (this.elapsed >= step) {
        tick(this.battle, step);
        this.elapsed -= step;
      }
    }
    this.render();
  }

  private child(parent: Node, name: string) {
    const node = new Node(name);
    node.layer = Layers.Enum.UI_2D;
    parent.addChild(node);
    node.addComponent(UITransform);
    return node;
  }

  private at(node: Node, x: number, y: number) {
    node.setPosition(x - width / 2, height / 2 - y);
  }

  private sprite(parent: Node, name: string) {
    const sprite = this.child(parent, name).addComponent(Sprite);
    sprite.sizeMode = Sprite.SizeMode.CUSTOM;
    return sprite;
  }

  private drawSprite(sprite: Sprite, entity: Entity, stretch = false) {
    const frame = this.frames.get(entity.art)!;
    if (sprite.spriteFrame !== frame) sprite.spriteFrame = frame;
    sprite.color = new Color(255, 255, 255, Math.round((entity.alpha ?? 1) * 255));
    const size = frame.originalSize;
    const scale = Math.min(entity.w / size.width, entity.h / size.height);
    const w = stretch ? entity.w : size.width * scale;
    const h = stretch ? entity.h : size.height * scale;
    sprite.node.getComponent(UITransform)!.setContentSize(w, h);
    this.at(sprite.node, entity.x, entity.y + (.5 - (entity.anchor ?? .5)) * h);
    sprite.node.setScale(entity.facing ?? 1, 1, 1);
    sprite.node.angle = entity.angle ?? 0;
    return { x: entity.x - w / 2, y: entity.y - (entity.anchor ?? .5) * h, w, h };
  }

  private stamp(parent: Node, art: string, x: number, y: number, w: number, h: number, stretch = false) {
    const sprite = this.sprite(parent, art);
    this.drawSprite(sprite, { art, x, y, w, h }, stretch);
    return sprite;
  }

  private buildMap(frame: Node) {
    const carpetSize = cell * 1.2;
    for (let row = 0; row * carpetSize < boardHeight; row++) {
      const y = row * carpetSize;
      const h = Math.min(carpetSize, boardHeight - y);
      for (let col = 0; col * carpetSize < boardWidth; col++) {
        const x = col * carpetSize;
        const w = Math.min(carpetSize, boardWidth - x);
        const weave = (row + col) % 2 === 0 ? 'weave-light-vertical' : 'weave-dark-horizontal';
        this.stamp(this.scenery, 'carpet/' + weave, left + x + w / 2, top + y + h / 2, w, h, true);
      }
    }
    this.buildRoad();
    this.stamp(this.scenery, 'lighting/window-sunlight', left + boardWidth / 2, top + boardHeight / 2,
      boardWidth, boardHeight, true);
    const xs = [0, left, left + boardWidth, width];
    const ys = [44, top, top + boardHeight];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        if (r === 1 && c === 1) continue;
        this.stamp(frame, 'glass-' + r + '-' + c, (xs[c] + xs[c + 1]) / 2, (ys[r] + ys[r + 1]) / 2,
          xs[c + 1] - xs[c], ys[r + 1] - ys[r], true);
      }
    }
    this.stamp(this.textLayer, 'hud/logo', 79, 22, 135, 38);
    this.stamp(this.textLayer, 'hud/coin', 444, 22, 29, 29);
    for (let i = 0; i < rules.lives; i++)
      this.stamp(this.textLayer, 'hud/alarm', 826 + i * 35, 22, 28, 32).node.name = 'life-' + i;
    this.stamp(this.textLayer, stapler + 'idle-open', 143, 607, 51, 35);
  }

  private buildRoad() {
    this.stamp(this.scenery, 'road/office-route-woven', left + boardWidth / 2, top + boardHeight / 2,
      boardWidth, boardHeight, true);
    const arrowPositions = new Set<string>();
    for (const path of paths) {
      for (let i = 1; i < path.length; i++) {
        const [x, y] = path[i - 1];
        const [ax, ay] = path[i];
        const dx = Math.sign(ax - x), dy = Math.sign(ay - y);
        const length = Math.abs(ax - x) + Math.abs(ay - y);
        const direction = dx > 0 ? 'e' : dx < 0 ? 'w' : dy > 0 ? 's' : 'n';
        for (let distance = length < 2 ? 0.5 : 0.85; distance < length - 0.35; distance += 2.1) {
          const arrowX = x + distance * dx, arrowY = y + distance * dy;
          const id = arrowX + ',' + arrowY;
          if (arrowPositions.has(id)) continue;
          arrowPositions.add(id);
          this.stamp(this.scenery, 'road/arrow-' + direction, centerX(arrowX), centerY(arrowY), 43, 43, true);
        }
      }
    }
  }

  private label(parent: Node, id: string, value: string, x: number, y: number, size: number, color = cream) {
    const label = this.labels[id] ??= this.child(parent, id).addComponent(Label);
    const font = /^[\dV+−\-:\s/.%]+$/.test(value) ? this.numberFont : this.chineseFont;
    if (font && label.font !== font) label.font = font;
    label.node.active = true;
    if (label.string !== value) label.string = value;
    label.fontSize = size;
    label.lineHeight = size + 4;
    label.color = color;
    this.at(label.node, x, y);
    this.usedLabels.add(id);
    return label;
  }

  private box(g: Graphics, x: number, y: number, w: number, h: number, color: Color, border?: Color) {
    g.rect(x - width / 2, height / 2 - y - h, w, h);
    g.fillColor = color;
    g.fill();
    if (border) {
      g.rect(x - width / 2, height / 2 - y - h, w, h);
      g.strokeColor = border;
      g.lineWidth = 2;
      g.stroke();
    }
  }

  private enemyHealth(g: Graphics, x: number, y: number, hp: number, maxHp: number) {
    const barWidth = 32;
    const barHeight = 7;
    const left = x - width / 2 - barWidth / 2;
    const bottom = height / 2 - y - barHeight;
    const fillWidth = (barWidth - 3) * Math.min(1, Math.max(0, hp / maxHp));
    const capsule = (px: number, py: number, w: number, h: number, color: Color) => {
      g.roundRect(px, py, w, h, Math.min(w, h) / 2);
      g.fillColor = color;
      g.fill();
    };

    capsule(left + .8, bottom - 1, barWidth, barHeight, healthShadow);
    capsule(left, bottom, barWidth, barHeight, healthTrack);
    if (fillWidth <= 0) return;
    capsule(left + 1.5, bottom + 1.25, fillWidth, 4.5, healthBase);
    capsule(left + 1.5, bottom + 2, fillWidth, 3.75, healthFill);
    if (fillWidth > 3)
      capsule(left + 2.5, bottom + 4.1, fillWidth - 2, 1, healthGloss);
  }

  private button(text: string, x: number, y: number, w: number, h: number, action: () => void, enabled = true) {
    this.box(this.controlsInk, x, y, w, h, enabled ? cream : new Color(146, 151, 131), ink);
    this.label(this.textLayer, 'button-' + text.split(' ')[0], text, x + w / 2, y + h / 2, 17, ink);
    this.controls.push({ x, y, w, h, action: enabled ? action : undefined });
  }

  private objectAction(kind: ObjectAction, price: number, x: number, y: number, enabled: boolean, action: () => void) {
    let sprites = this.actionSprites.get(kind);
    if (!sprites) {
      sprites = { icon: this.sprite(this.textLayer, kind), coin: this.sprite(this.textLayer, kind + '-coin') };
      this.actionSprites.set(kind, sprites);
    }
    const cy = y + actionHeight / 2;
    const alpha = enabled ? 1 : .48;
    const g = this.controlsInk;
    const chipX = x + 28 - width / 2;
    const chipY = height / 2 - cy - 10;
    g.roundRect(chipX, chipY, 62, 20, 8);
    g.fillColor = new Color(39, 34, 25, enabled ? 246 : 165);
    g.fill();
    sprites.icon.node.active = true;
    sprites.coin.node.active = true;
    this.drawSprite(sprites.icon, { art: 'hud/action-' + kind, x: x + 18, y: cy, w: 36, h: 36, alpha });
    this.drawSprite(sprites.coin, { art: 'hud/coin', x: x + 79, y: cy, w: 11, h: 11, alpha });
    this.label(this.textLayer, 'action-price-' + kind, '−' + price, x + 54, cy, 14,
      enabled ? cream : new Color(211, 195, 160));
    this.controls.push({ x, y, w: actionWidth, h: actionHeight, action: enabled ? action : undefined });
  }

  private render() {
    const battle = this.battle;
    const ground = this.groundInk;
    const overlay = this.worldInk;
    ground.clear();
    overlay.clear();
    this.controlsInk.clear();
    this.controls.length = 0;
    this.objectHits.length = 0;
    this.usedLabels.clear();
    const entities: Entity[] = [];
    const transients: Entity[] = [];
    const props = new Set<any>();
    for (const tile of battle.tiles.values())
      if (typeof tile === 'object' && tile.type !== 'tower') props.add(tile);
    for (const object of props) {
      const art = 'furniture/' + object.type;
      const visualHeight = this.frames.get(art)!.originalSize.height / 2;
      entities.push({ art,
        x: left + (object.x + object.w / 2) * cell, y: top + (object.y + object.h) * cell,
        w: object.w * cell, h: visualHeight, anchor: 1, object });
    }
    for (const [x, y] of entrances)
      entities.push({ art: 'props/entrance', x: centerX(x) - 4, y: centerY(y) + 15, w: 43, h: 75, anchor: 1 });
    const goalX = centerX(goal[0]) - 32;
    const goalY = centerY(goal[1]) + 26;
    entities.push({ art: 'props/goal', x: goalX, y: goalY, w: 105, h: 100, anchor: 1 });
    for (const tower of battle.towers) {
      const x = centerX(tower.x + (tower.w - 1) / 2);
      const y = centerY(tower.y + (tower.h - 1) / 2) + 14;
      const idle = (this.visualTime + tower.x * .09) % .8;
      const dip = idle >= .7 || (idle >= .42 && idle < .52);
      const pose = tower.fire > .15 ? 'fire-windup' : tower.fire > .1 ? 'fire-release'
        : tower.fire > 0 ? 'fire-recover' : dip ? 'idle-dip' : 'idle-open';
      entities.push({ art: stapler + pose, x, y, w: 57, h: 50, anchor: 320 / 352, object: tower });
      this.label(this.worldLabels, 'tower-' + key(tower.x, tower.y), 'V' + (tower.level + 1), x, y + 9, 12, gold);
    }
    let speechCount = 0;
    for (const enemy of battle.enemies) {
      const x = centerX(enemy.x), y = centerY(enemy.y) + 12;
      const pose = enemy.hit ? 'hit-01' : 'walk-0' + (1 + Math.floor(enemy.distance * 11) % 4);
      entities.push({ art: actor + pose, x, y, w: 67, h: 62, anchor: 352 / 384, facing: enemy.facing });
      this.enemyHealth(overlay, x, y - 55, enemy.hp, enemy.stats.hp);
      if (enemy.speech.text && enemy.speech.until > battle.clock) {
        const bubble = this.speechPool[speechCount] ??= new EnemySpeechBubble(
          this.speechLayer, this.frames.get('hud/speech-body')!, this.frames.get('hud/speech-tail')!,
          this.chineseFont,
        );
        bubble.show(enemy.speech.text, x - width / 2, height / 2 - (y - 58),
          left - width / 2, left + boardWidth - width / 2, height / 2 - 47);
        speechCount++;
      }
    }
    for (let i = speechCount; i < this.speechPool.length; i++) this.speechPool[i].node.active = false;
    for (const effect of battle.effects) {
      const x = centerX(effect.x), y = centerY(effect.y);
      const alpha = effect.left / effect.total;
      if (effect.type === 'down') {
        const pose = 'death-0' + Math.min(3, 1 + Math.floor((effect.total - effect.left) / .09));
        entities.push({ art: actor + pose, x, y: y + 12, w: 67, h: 62, anchor: 352 / 384,
          facing: effect.facing, alpha: Math.min(1, effect.left / .24) });
      } else if (effect.type === 'shot') {
        const dx = centerX(effect.toX) - x - 21, dy = centerY(effect.toY) - y - 6;
        transients.push({ art: stapler + 'projectile-staple', x: x + 21 + dx * (1 - alpha),
          y: y + 6 + dy * (1 - alpha), w: 19, h: 19, angle: -Math.atan2(dy, dx) * 180 / Math.PI });
      } else if (effect.type === 'impact') {
        transients.push({ art: 'hud/impact', x, y, w: 28, h: 28, alpha });
      } else if (effect.type === 'escape') {
        this.label(this.worldLabels, 'escape', '有空吗？ −1', goalX, goalY - 93, 16, red);
      }
    }
    if (battle.job) {
      const { object, left: remaining, total } = battle.job;
      const x = left + (object.x + object.w / 2) * cell;
      const y = top + (object.y + object.h / 2) * cell;
      transients.push({ art: 'hud/mover', x, y, w: 34, h: 34 });
      this.box(overlay, x - 20, y + 17, 40, 5, ink);
      this.box(overlay, x - 20, y + 17, 40 * (1 - remaining / total), 5, gold);
    }
    const drag = this.active() ? this.drag : null;
    this.dragSprite.node.active = drag !== null;
    if (drag) {
      this.drawSprite(this.dragSprite, {
        art: stapler + 'idle-open', x: drag.x, y: drag.y - 12, w: 57, h: 50, alpha: .62,
      });
      const tile = this.tile(drag);
      if (tile && canPlace(battle, tile.x, tile.y, weapon)) {
        this.placementMarker(overlay, tile.x, tile.y, weapon.w, weapon.h);
      }
    }
    if (this.selected && this.active()) {
      const { x, y, w, h } = this.selected;
      this.dashedFootprint(overlay, x, y, w, h, gold, new Color(255, 210, 108, 48));
      if (this.selected.type === 'tower')
        this.range(ground, centerX(x + (w - 1) / 2), centerY(y + (h - 1) / 2),
          this.selected.weapon.levels[this.selected.level].range, green);
    }
    entities.sort((a, b) => a.y - b.y);
    entities.push(...transients);
    for (const [index, entity] of entities.entries()) {
      const sprite = this.actorPool[index] ??= this.sprite(this.actors, 'Entity ' + index);
      sprite.node.active = true;
      const bounds = this.drawSprite(sprite, entity);
      if (entity.object) this.objectHits.push({ bounds, object: entity.object });
    }
    for (let i = entities.length; i < this.actorPool.length; i++) this.actorPool[i].node.active = false;
    this.renderHud();
    for (const [id, label] of Object.entries(this.labels)) label.node.active = this.usedLabels.has(id);
  }

  private placementMarker(g: Graphics, x: number, y: number, w: number, h: number) {
    const x0 = left + x * cell + 3 - width / 2;
    const y0 = height / 2 - top - (y + h) * cell + 3;
    const cx = x0 + (w * cell - 6) / 2;
    const cy = y0 + (h * cell - 6) / 2;
    g.roundRect(x0, y0, w * cell - 6, h * cell - 6, 6);
    g.fillColor = new Color(0, 0, 0, 77);
    g.fill();
    this.dashedFootprint(g, x, y, w, h, new Color(255, 246, 224));

    g.lineCap = Graphics.LineCap.ROUND;
    for (const [dx, dy, color] of [
      [1, -1, new Color(31, 25, 18, 170)],
      [0, 0, new Color(255, 248, 225)],
    ] as const) {
      g.strokeColor = color;
      g.lineWidth = 3.5;
      g.moveTo(cx + dx - 6, cy + dy);
      g.lineTo(cx + dx + 6, cy + dy);
      g.moveTo(cx + dx, cy + dy - 6);
      g.lineTo(cx + dx, cy + dy + 6);
      g.stroke();
    }
    g.lineCap = Graphics.LineCap.BUTT;
  }

  private dashedFootprint(g: Graphics, x: number, y: number, w: number, h: number, color: Color, fill?: Color) {
    const x0 = left + x * cell + 3 - width / 2;
    const y0 = height / 2 - top - (y + h) * cell + 3;
    const x1 = x0 + w * cell - 6;
    const y1 = y0 + h * cell - 6;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    const corner = 9;
    if (fill) {
      g.roundRect(x0, y0, x1 - x0, y1 - y0, 6);
      g.fillColor = fill;
      g.fill();
    }
    g.lineCap = Graphics.LineCap.ROUND;
    g.lineWidth = 2;
    g.strokeColor = color;
    for (const [edgeX, dx] of [[x0, 1], [x1, -1]]) {
      for (const [edgeY, dy] of [[y0, 1], [y1, -1]]) {
        g.moveTo(edgeX, edgeY + dy * corner);
        g.lineTo(edgeX, edgeY + dy * 5);
        g.quadraticCurveTo(edgeX, edgeY, edgeX + dx * 5, edgeY);
        g.lineTo(edgeX + dx * corner, edgeY);
      }
      const half = (y1 - y0) * .19;
      g.moveTo(edgeX, cy - half);
      g.lineTo(edgeX, cy + half);
    }
    for (const edgeY of [y0, y1]) {
      const half = (x1 - x0) * .19;
      g.moveTo(cx - half, edgeY);
      g.lineTo(cx + half, edgeY);
    }
    g.stroke();
    g.lineCap = Graphics.LineCap.BUTT;
  }

  private range(g: Graphics, x: number, y: number, radius: number, color: Color) {
    g.circle(x - width / 2, height / 2 - y, radius * cell);
    g.fillColor = color;
    g.fill();
  }

  private waveBanner(wave: number, clock: number) {
    const age = clock - this.battle.waveStartedAt;
    if (age < 0 || age >= 1.85) return;
    const enter = Math.min(1, age / .3);
    const scale = .58 + .42 * (1 - (1 - enter) ** 3);
    const opacity = Math.min(1, (1.85 - age) / .25);
    const centerY = top + boardHeight / 2;
    const panelWidth = 356 * scale;
    const panelHeight = 53 * scale;
    const g = this.controlsInk;
    g.roundRect(-panelWidth / 2, height / 2 - centerY - panelHeight / 2, panelWidth, panelHeight, 11 * scale);
    g.fillColor = new Color(13, 37, 39, Math.round(233 * opacity));
    g.fill();
    const label = this.label(this.textLayer, 'alert',
      '第 ' + (wave + 1) + ' 波 · ' + waves[wave].title, width / 2, centerY, 28,
      new Color(255, 246, 216, Math.round(255 * opacity)));
    label.node.setScale(scale, scale, 1);
  }

  private renderHud() {
    for (const sprites of this.actionSprites.values()) {
      sprites.icon.node.active = false;
      sprites.coin.node.active = false;
    }
    const { phase, clock, lives, gold: balance, wave, nextWaveAt } = this.battle;
    const time = phase === 'clockout' || phase === 'won' ? '18:00' : '17:' + (55 + Math.min(4, Math.floor(clock / 36)));
    this.box(this.controlsInk, 0, 0, width, 44, ink);
    this.box(this.controlsInk, 0, top + boardHeight, width, height - top - boardHeight, ink);
    this.label(this.textLayer, 'time', time, 200, 22, 23);
    this.label(this.textLayer, 'wave', '第 ' + (wave + 1) + '/' + waves.length + ' 波', 331, 22, 23);
    this.label(this.textLayer, 'wallet', String(balance), 490, 22, 23, gold);
    for (let i = 0; i < rules.lives; i++) {
      const sprite = this.textLayer.getChildByName('life-' + i)!.getComponent(Sprite)!;
      sprite.color = new Color(255, 255, 255, i < lives ? 255 : 65);
    }
    this.box(this.controlsInk, 35, 589, 175, 36, balance >= weapon.levels[0].cost ? cream : new Color(146, 151, 131), ink);
    this.label(this.textLayer, 'inventory', '订书机', 76, 607, 17, ink);
    this.label(this.textLayer, 'price', '40', 185, 607, 17, ink);
    if (phase === 'ready') this.button('开始防守', 1007, 5, 102, 34, () => { startWave(this.battle); });
    if (phase === 'running') {
      this.button(this.paused ? '继续' : '暂停', 1021, 5, 88, 34, () => { this.paused = !this.paused; });
      if (nextWaveAt === null) {
        this.waveBanner(wave, clock);
      } else {
        const seconds = Math.max(1, Math.min(rules.waveBreak, Math.ceil(nextWaveAt - clock)));
        this.button('下一波 ' + seconds + ' 秒', 680, 5, 127, 34, () => { startWave(this.battle); }, !this.paused);
      }
    }
    if (this.selected && this.active()) {
      const selected = this.selected;
      const next = selected.type === 'tower' && selected.weapon.levels[selected.level + 1];
      const menuWidth = next ? actionWidth * 2 + actionGap : actionWidth;
      const center = left + (selected.x + selected.w / 2) * cell;
      const x = Math.max(left + 4, Math.min(center - menuWidth / 2, left + boardWidth - menuWidth - 4));
      const objectTop = top + selected.y * cell;
      const preferredY = objectTop >= top + actionHeight + 7
        ? objectTop - actionHeight - 5 : objectTop + selected.h * cell + 5;
      const y = Math.min(preferredY, top + boardHeight - actionHeight - 4);
      this.objectAction('remove', removalCost(selected), x, y, canRemove(this.battle, selected),
        () => { if (clear(this.battle, selected)) this.selected = null; });
      if (next) this.objectAction('upgrade', next.cost, x + actionWidth + actionGap, y, balance >= next.cost,
        () => upgrade(this.battle, selected));
    }
    if (phase === 'clockout')
      this.button('18:00 · 打卡下班', 897, 407, 163, 37, () => clockOut(this.battle));
    if (phase === 'won' || phase === 'lost') {
      this.box(this.controlsInk, left, top, boardWidth, boardHeight, new Color(6, 25, 30, 214));
      this.label(this.textLayer, 'result', phase === 'won' ? '滴！准时下班' : '滴！下班失败', 560, 261, 33);
      this.label(this.textLayer, 'summary', '击倒 ' + this.battle.kills + ' · 漏过 ' + this.battle.escaped, 560, 306, 21);
      this.button('再玩一局', 497, 336, 126, 39, () => {
        this.battle = newBattle();
        this.selected = null;
        this.paused = false;
        this.elapsed = 0;
        this.visualTime = 0;
      });
    }
  }

  private active() {
    return !this.paused && (this.battle.phase === 'ready' || this.battle.phase === 'running');
  }

  private point(event: EventTouch | EventMouse): Point {
    const camera = this.node.getComponent(Canvas)!.cameraComponent!;
    const screen = event.getLocation();
    // Project through the same camera that draws the board, including preview resizing.
    const world = camera.screenToWorld(new Vec3(screen.x, screen.y, 0));
    const local = this.root.getComponent(UITransform)!.convertToNodeSpaceAR(world);
    return { x: local.x + width / 2, y: height / 2 - local.y };
  }

  private tile(p: Point) {
    const x = Math.floor((p.x - left) / cell), y = Math.floor((p.y - top) / cell);
    return x >= 0 && x < cols && y >= 0 && y < rows ? { x, y } : null;
  }

  private contains(p: Point, x: number, y: number, w: number, h: number) {
    return p.x >= x && p.x < x + w && p.y >= y && p.y < y + h;
  }

  private begin(event: EventTouch) {
    this.press(event.getID(), this.point(event));
  }

  private press(id: number | null, point: Point) {
    if (id === null) return;
    if (this.touchId !== null) return;
    this.touchId = id;
    if (this.active() && this.battle.gold >= weapon.levels[0].cost && this.contains(point, 35, 589, 175, 36)) {
      this.drag = point;
      this.selected = null;
    }
  }

  private move(event: EventTouch) {
    if (event.getID() === this.touchId && this.drag) this.drag = this.point(event);
  }

  private end(event: EventTouch) {
    this.release(event.getID(), this.point(event));
  }

  private release(id: number | null, point: Point) {
    if (id === null || id !== this.touchId) return;
    const dragged = this.drag !== null;
    this.drag = null;
    this.touchId = null;
    const tile = this.tile(point);
    if (dragged) {
      if (tile && this.active()) place(this.battle, tile.x, tile.y, weapon);
      return;
    }
    const control = this.controls.find(c => this.contains(point, c.x, c.y, c.w, c.h));
    if (control) {
      control.action?.();
      return;
    }
    if (!this.active()) return;
    let item = tile && this.battle.tiles.get(key(tile.x, tile.y));
    for (let i = this.objectHits.length - 1; i >= 0; i--) {
      const { bounds, object } = this.objectHits[i];
      if (!this.contains(point, bounds.x, bounds.y, bounds.w, bounds.h)) continue;
      item = object;
      break;
    }
    this.selected = item && typeof item === 'object' && item !== this.battle.job?.object ? item : null;
  }

  private mouseDown(event: EventMouse) {
    if (event.getButton() === EventMouse.BUTTON_LEFT) this.press(mouseId, this.point(event));
  }

  private mouseMove(event: EventMouse) {
    if (this.touchId === mouseId && this.drag) this.drag = this.point(event);
  }

  private mouseUp(event: EventMouse) {
    if (event.getButton() === EventMouse.BUTTON_LEFT) this.release(mouseId, this.point(event));
  }

  private cancel(event: EventTouch) {
    if (event.getID() !== this.touchId) return;
    this.touchId = null;
    this.drag = null;
  }

  private hide() {
    this.touchId = null;
    this.drag = null;
    if (this.battle.phase === 'running') this.paused = true;
  }
}
