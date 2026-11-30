import {
  _decorator, Canvas, Color, Component, EventMouse, EventTouch, game, Game, Graphics, ImageAsset,
  input, Input, Label, Layers, Mask, Node, ResolutionPolicy, resources, Sprite,
  SpriteFrame, TTFFont, UITransform, Vec3, view,
} from 'cc';
import {
  beamArea, blameRules, canPlace, canRemove, clear, clockOut, coffeeSlow, newBattle, place, removalRefund, rules,
  selectPriorityTarget, startWave, targetCenter, tick, upgrade, waves, weapons,
} from '../battle/battle.js';
import { cols, entrances, goal, key, paths, rows } from '../config/level-one.js';
import { DEV } from 'cc/env';
import { weaponActionLayout } from '../ui/weapon-action-layout.js';
import { createProgressChaserCase } from '../debug/progress-chaser-case.js';
import { createBlameShifterCase } from '../debug/blame-shifter-case.js';
import { createMessageStormCase } from '../debug/message-storm-case.js';
import { EnemySpeechBubble } from './EnemySpeechBubble';

const width = 1120;
const height = 630;
const cell = 48;
const left = 56;
const top = 90;
const boardWidth = cols * cell;
const boardHeight = rows * cell;
const step = 1 / 60;
const shelf = { x: 24, y: 577, w: 1072, h: 45, cardWidth: 172, pitch: 184 };
const shelfWeapons = [
  weapons.stapler, weapons.projector, weapons.coffeeMachine, weapons.shredder, weapons.stampCannon, weapons.paperclip, weapons.messageStorm,
];
const shelfContentWidth = (shelfWeapons.length - 1) * shelf.pitch + shelf.cardWidth;
const shelfInset = Math.max(0, (shelf.w - shelfContentWidth) / 2);
const inventory = shelfWeapons.map((weapon, index) => ({ weapon, x: shelf.x + shelfInset + index * shelf.pitch }));
const shelfScrollMax = Math.max(0, shelfContentWidth - shelf.w);
const shelfOverscroll = 34;
const officeProps = ['desk-single', 'desk-double', 'plant-single', 'planter-short',
  'planter-long', 'meeting-long', 'meeting-round', 'cabinet-short', 'cabinet-long'];
const actor = 'enemies/office-worker/';
const blameShifter = 'enemies/blame-shifter/';
const enemyArt = (type: string) => type === 'blame-shifter' ? blameShifter : actor;
const enemyPoses = ['walk-01', 'walk-02', 'walk-03', 'walk-04', 'death-03'];
const staplerPoses = ['idle-open', 'idle-dip', 'fire-windup', 'fire-release', 'fire-recover'];
const projectorPoses = ['idle-open', 'idle-glow', 'charge', 'fire'];
const towerArt = (art: string, pose: string) => art + '/topdown/' + pose;
const towerBase = 'weapons/wood-base';
const cream = new Color(255, 239, 204);
const ink = new Color(25, 45, 43);
const gold = new Color(255, 210, 108);
const green = new Color(191, 230, 156, 110);
const refundGreen = new Color(191, 230, 156);
const red = new Color(249, 115, 93, 160);
const healthShadow = new Color(22, 20, 17, 135);
const healthTrack = new Color(55, 34, 30);
const healthBase = new Color(157, 43, 35);
const healthFill = new Color(236, 84, 69);
const healthGloss = new Color(255, 195, 159, 225);
const obstacleHealth = [new Color(25, 50, 74), new Color(35, 104, 166),
  new Color(70, 159, 235), new Color(168, 228, 255, 225)];
const enemyHealth = [healthTrack, healthBase, healthFill, healthGloss];
const actionWidth = 90;
const actionHeight = 36;
const actionGap = 6;
const centerX = (x: number) => left + (x + .5) * cell;
const centerY = (y: number) => top + (y + .5) * cell;
const assets = new Set([
  'carpet/weave-light-vertical', 'carpet/weave-dark-horizontal',
  towerBase,
  'road/office-route-woven', 'lighting/window-sunlight',
  ...['n', 'e', 's', 'w'].map(name => 'road/arrow-' + name),
  ...officeProps.map(name => 'furniture/' + name),
  'props/entrance', 'props/goal',
  ...enemyPoses.map(pose => actor + pose),
  ...enemyPoses.map(pose => blameShifter + pose),
  ...['blame-warning', 'blame-point', 'blame-point-02', 'blame-fail', 'pan'].map(pose => blameShifter + pose),
  ...['logo', 'coin', 'speech-body', 'speech-tail',
    'action-remove', 'action-upgrade'].map(name => 'hud/' + name),
  'glass-0-0', 'glass-0-1', 'glass-0-2', 'glass-1-0', 'glass-1-2',
]);
for (const { weapon } of inventory) {
  const { hitFeedback, levels } = weapon;
  for (const level of levels) {
    const poses = ('coffee' in weapon || 'paper' in weapon || 'stamp' in weapon || 'chain' in weapon || 'message' in weapon) ? ['idle-open'] : 'beam' in weapon ? projectorPoses : staplerPoses;
    for (const pose of poses)
      assets.add(towerArt(level.art, pose));
    if (!('beam' in weapon) && !('coffee' in weapon) && !('paper' in weapon) && !('stamp' in weapon) && !('chain' in weapon) && !('message' in weapon)) assets.add(level.art + '/projectile-staple');
  }
  if (hitFeedback.impactArt) assets.add(hitFeedback.impactArt);
  for (const pose of hitFeedback.reactionFrames) {
    assets.add(actor + pose);
    assets.add(blameShifter + pose);
  }
}

type Point = { x: number; y: number };
type Bounds = { x: number; y: number; w: number; h: number };
type Entity = { art: string; x: number; y: number; w: number; h: number; depthY?: number; anchor?: number; facing?: number; alpha?: number; angle?: number; object?: object };
type Control = Bounds & { action?: () => void };
type ObjectAction = 'remove' | 'upgrade';
const mouseId = -1;

@_decorator.ccclass('OfficeBattle')
export class OfficeBattle extends Component {
  private battle = newBattle();
  private weaponCase = false;
  private enemyCase = false;
  private progressCase = false;
  private enemyCaseStop = '';
  private selected: any = null;
  private drag: Point | null = null;
  private dragWeapon: (typeof inventory)[number]['weapon'] | null = null;
  private shelfOffset = 0;
  private shelfGesture: { start: Point; offset: number; item?: typeof inventory[number]; scrolling: boolean } | null = null;
  private shelfContent!: Node;
  private shelfInk!: Graphics;
  private touchId: number | null = null;
  private paused = false;
  private elapsed = 0;
  private visualTime = 0;
  private clockOutStartedAt = 0;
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
    if (DEV && typeof location !== 'undefined') {
      const query = new URLSearchParams(location.search);
      if (query.get('enemyCase') === 'blameShifter') {
        this.battle = createBlameShifterCase(query.get('mode') ?? 'mixed', query.get('weapon') ?? 'stapler',
          Math.max(0, Math.min(2, Math.floor(Number(query.get('level') ?? 1) || 1) - 1)));
        this.enemyCase = true;
        this.enemyCaseStop = query.get('stopAt') ?? '';
      } else if (query.get('enemyCase') === 'progressChaser') {
        const level = Math.max(0, Math.min(2, Math.floor(Number(query.get('level') ?? 1) || 1) - 1));
        this.battle = createProgressChaserCase(query.get('mode') ?? 'showcase', level);
        this.progressCase = true;
      } else if (query.get('weaponCase') === 'messageStorm') {
        const level = Math.max(0, Math.min(2, Math.floor(Number(query.get('level') ?? 1) || 1) - 1));
        const type = query.get('enemy') === 'blame-shifter' ? 'blame-shifter' : 'office-worker';
        this.battle = createMessageStormCase(level, type);
        this.weaponCase = true;
      }
    }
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
    const viewport = this.child(this.textLayer, '武器库裁切区');
    this.at(viewport, shelf.x + shelf.w / 2, shelf.y + shelf.h / 2);
    viewport.getComponent(UITransform)!.setContentSize(shelf.w, shelf.h);
    viewport.addComponent(Mask);
    this.shelfContent = this.child(viewport, '武器卡片');
    this.shelfInk = this.child(this.shelfContent, '卡片底色').addComponent(Graphics);
    this.dragSprite = this.sprite(this.root, '拖拽武器预览');
    this.dragSprite.node.active = false;
    this.label(this.textLayer, 'loading', '正在加载办公室…', width / 2, height / 2, 26);
    try {
      const artReady = Promise.all(Array.from(assets, name => new Promise<void>((resolve, reject) => {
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
        if (this.enemyCase && this.enemyCaseStop) {
          const shifter = this.battle.enemies.find(enemy => enemy.type === 'blame-shifter');
          const launch = this.battle.blamePans.length > 0;
          const contact = this.battle.effects.some(effect => effect.type === 'blame-contact');
          const flight = this.battle.blamePans.some(pan => Math.hypot(pan.x - pan.fromX, pan.y - pan.fromY) >=
            Math.max(.1, (Math.hypot(pan.target.x - pan.fromX, pan.target.y - pan.fromY) - .3) / 2));
          if ((this.enemyCaseStop === 'launch' && launch) ||
              ((this.enemyCaseStop === 'contact' || this.enemyCaseStop === 'pass') && contact) ||
              (this.enemyCaseStop === 'flight' && flight) ||
              (this.enemyCaseStop === 'hit' && shifter && shifter.hp < shifter.stats.hp) ||
              (this.enemyCaseStop === 'down' && shifter === undefined)) {
            this.paused = true;
            this.enemyCaseStop = '';
            break;
          }
        }
      }
    }
    if (!this.shelfGesture) {
      const edge = Math.max(0, Math.min(shelfScrollMax, this.shelfOffset));
      const change = this.shelfOffset - edge;
      this.shelfOffset = Math.abs(change) < .1 ? edge : edge + change * Math.exp(-18 * dt);
    }
    if (this.battle.phase === 'clockout') {
      clockOut(this.battle);
      this.clockOutStartedAt = this.visualTime;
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
    for (const { weapon, x } of inventory) {
      this.stamp(this.shelfContent, towerArt(weapon.levels[0].art, 'idle-open'), x + 32, 599.5, 44, 40);
      this.stamp(this.shelfContent, 'hud/coin', x + 82.5, 610, 13, 13);
    }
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

  private healthBar(g: Graphics, x: number, y: number, hp: number, maxHp: number, palette: Color[]) {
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
    capsule(left, bottom, barWidth, barHeight, palette[0]);
    if (fillWidth <= 0) return;
    capsule(left + 1.5, bottom + 1.25, fillWidth, 4.5, palette[1]);
    capsule(left + 1.5, bottom + 2, fillWidth, 3.75, palette[2]);
    if (fillWidth > 3)
      capsule(left + 2.5, bottom + 4.1, fillWidth - 2, 1, palette[3]);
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
    const amount = (kind === 'remove' ? '+' : '−') + price;
    this.label(this.textLayer, 'action-price-' + kind, amount, x + 54, cy, 14,
      enabled ? (kind === 'remove' ? refundGreen : cream) : new Color(211, 195, 160));
    this.controls.push({ x, y, w: actionWidth, h: actionHeight, action: enabled ? action : undefined });
  }

  private drawCoffeePuddle(g: Graphics, x: number, y: number, angle: number,
    radius: number, age: number, alpha: number, shapePhase: number) {
    const growth = 1 - Math.max(0, 1 - age / .32) ** 2;
    const fx = Math.cos(angle), fy = -Math.sin(angle);
    const cx = x - width / 2 + fx * radius * (.18 + .36 * growth);
    const cy = height / 2 - y + fy * radius * (.18 + .36 * growth);
    const point = (forward: number, side: number) => ({
      x: cx + radius * growth * (fx * forward - fy * side),
      y: cy + radius * growth * (fy * forward + fx * side),
    });
    const outline = (scale: number, color: Color) => {
      const points = Array.from({ length: 16 }, (_, i) => {
        const t = i * Math.PI / 8;
        const edge = 1 + .14 * Math.sin(3 * t + shapePhase) + .11 * Math.sin(5 * t - shapePhase * 2);
        return point(Math.cos(t) * .41 * scale * edge, Math.sin(t) * .55 * scale * edge);
      });
      const last = points[points.length - 1];
      g.moveTo((last.x + points[0].x) / 2, (last.y + points[0].y) / 2);
      for (let i = 0; i < points.length; i++) {
        const current = points[i], next = points[(i + 1) % points.length];
        g.quadraticCurveTo(current.x, current.y, (current.x + next.x) / 2, (current.y + next.y) / 2);
      }
      g.close();
      g.fillColor = color;
      g.fill();
    };
    outline(1, new Color(108, 52, 30, 125 * alpha));
    outline(.89, new Color(177, 95, 46, 58 * alpha));
    g.lineWidth = 2;
    g.strokeColor = new Color(255, 194, 121, (100 + 25 * Math.sin(age * 5)) * alpha * growth);
    const start = point(.02, .35), control = point(.22, .43), end = point(.31, .24);
    g.moveTo(start.x, start.y);
    g.quadraticCurveTo(control.x, control.y, end.x, end.y);
    g.stroke();
    for (let i = 0; i < 6; i++) {
      const bubble = point(Math.cos(i * 2.4) * .26, Math.sin(i * 2.4) * .34);
      g.circle(bubble.x, bubble.y, (.9 + i % 3) * growth);
    }
    g.fillColor = new Color(244, 174, 108, 125 * alpha);
    g.fill();
  }

  private drawCoffeeSteam(g: Graphics, x: number, y: number, angle: number, time: number, pressure: number) {
    const cx = x - width / 2 + Math.cos(angle) * 12;
    const cy = height / 2 - y - Math.sin(angle) * 12 + 8;
    for (let i = 0; i < 3; i++) {
      const phase = (time * (1 + pressure) + i / 3) % 1;
      g.lineWidth = 2 + pressure;
      g.strokeColor = new Color(255, 232, 198, Math.sin(phase * Math.PI) * (80 + pressure * 90));
      const px = cx + (i - 1) * 5, py = cy + phase * 15;
      g.moveTo(px, py);
      g.bezierCurveTo(px - 5, py + 4, px + 5, py + 7, px + 1, py + 11);
      g.stroke();
    }
  }

  private drawCoffeeSpray(g: Graphics, x: number, y: number, angle: number, radius: number, progress: number, level: number) {
    const fade = 1 - progress;
    for (let i = 0; i < 15 + level * 5; i++) {
      const direction = angle + ((i % 5) - 2) * .21;
      const travel = 14 + radius * (.2 + (i % 3) * .24) * (1 - fade ** 2);
      const dx = Math.cos(direction), dy = -Math.sin(direction);
      const px = x - width / 2 + dx * travel;
      const py = height / 2 - y + dy * travel + Math.sin(Math.PI * progress) * (7 + i % 3 * 5 + level * 4);
      g.lineWidth = (2 + i % 3) * fade;
      g.strokeColor = new Color(223, 134, 65, 245 * fade);
      const tail = (7 + i % 3 * 5) * fade;
      g.moveTo(px - dx * tail, py - dy * tail);
      g.lineTo(px, py);
      g.stroke();
      g.circle(px, py, (1.5 + i % 3) * fade);
      g.fillColor = new Color(255, 207, 145, 248 * fade);
      g.fill();
    }
  }

  private drawMessageBubble(g: Graphics, screenX: number, screenY: number, size: number, alpha: number) {
    const x = screenX - width / 2, y = height / 2 - screenY;
    g.roundRect(x - size / 2, y - size * .34, size, size * .68, size * .17);
    g.fillColor = new Color(240, 255, 246, 245 * alpha);
    g.fill();
    g.moveTo(x - size * .28, y - size * .25);
    g.lineTo(x - size * .36, y - size * .54);
    g.lineTo(x, y - size * .26);
    g.close();
    g.fill();
    g.lineWidth = Math.max(1, size * .07);
    g.strokeColor = new Color(84, 72, 123, 220 * alpha);
    for (let i = 0; i < 2; i++) {
      const yy = y + size * (.13 - i * .21);
      g.moveTo(x - size * .28, yy);
      g.lineTo(x + size * .20, yy);
    }
    g.stroke();
    g.circle(x + size * .4, y + size * .29, size * .15);
    g.fillColor = new Color(249, 117, 105, 255 * alpha);
    g.fill();
  }

  private drawMessageStun(g: Graphics, x: number, y: number, left: number, time: number) {
    const alpha = Math.min(1, left / .15);
    for (let i = 0; i < 3; i++) {
      const angle = time * 3 + i * Math.PI * 2 / 3;
      this.drawMessageBubble(g, x + Math.cos(angle) * 17, y + Math.sin(angle) * 5, 10, alpha);
    }
  }

  private drawMessageBurst(g: Graphics, screenX: number, screenY: number, radius: number, level: number, age: number) {
    const x = screenX - width / 2, y = height / 2 - screenY;
    const alpha = 1 - age;
    const reach = radius > 0 ? radius * cell : 10 + level * 3;
    if (age < .2) this.drawMessageBubble(g, screenX, screenY, 18 + age * 90, 1 - age / .2);
    const r = reach * Math.min(1, age * 2.4);
    g.circle(x, y, Math.max(1, r));
    g.lineWidth = (radius > 0 ? 5 : 3) * alpha + 1;
    g.strokeColor = new Color(245, 255, 255, 235 * alpha);
    g.stroke();
    g.circle(x, y, Math.max(1, r * .88));
    g.fillColor = new Color(220, 248, 243, 45 * alpha);
    g.fill();
    const count = radius > 0 ? 12 : 5;
    for (let i = 0; i < count; i++) {
      const a = i * Math.PI * 2 / count + level * .4;
      const distance = (8 + reach * age) * (i % 2 ? 1 : .75);
      const px = x + Math.cos(a) * distance, py = y + Math.sin(a) * distance;
      g.circle(px, py, (2 + i % 3) * alpha + .5);
      g.lineWidth = 1.2;
      g.strokeColor = new Color(250, 255, 255, 230 * alpha);
      g.stroke();
    }
  }

  private drawPaperclipArc(g: Graphics, effect: any) {
    const age = effect.total - effect.left;
    const alpha = Math.max(0, 1 - Math.max(0, age - effect.hold) / (effect.total - effect.hold));
    const x = centerX(effect.x) - width / 2;
    const y = height / 2 - centerY(effect.y) + effect.fromLift * cell;
    const toX = centerX(effect.toX) - width / 2;
    const toY = height / 2 - centerY(effect.toY) + effect.toLift * cell;
    const dx = toX - x, dy = toY - y, length = Math.hypot(dx, dy);
    const nx = -dy / (length || 1), ny = dx / (length || 1);
    const points = [{ x, y }];
    for (let i = 1; i < 10; i++) {
      const t = i / 10;
      const bend = Math.sin(t * Math.PI) * (Math.min(18, length * .22) * (effect.hop % 2 ? -1 : 1)
        + Math.sin(t * Math.PI * 5 + effect.seed) * 7);
      points.push({ x: x + dx * t + nx * bend, y: y + dy * t + ny * bend });
    }
    points.push({ x: toX, y: toY });
    // Stable curved geometry, wide cyan halo and a bright white core; no per-frame jitter.
    for (const [lineWidth, color] of [
      [10 + effect.level, new Color(35, 170, 255, 48 * alpha)],
      [4 + effect.level * .3, new Color(75, 225, 255, 205 * alpha)],
      [1.6, new Color(245, 255, 255, 255 * alpha)],
    ] as [number, Color][]) {
      g.lineWidth = lineWidth;
      g.strokeColor = color;
      g.moveTo(x, y);
      for (let i = 1; i < points.length - 1; i++) {
        const a = points[i], b = points[i + 1];
        g.quadraticCurveTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2);
      }
      g.lineTo(toX, toY);
      g.stroke();
    }
    const flash = Math.max(0, 1 - age / .14);
    if (flash > 0) {
      g.circle(toX, toY, 4 + flash * 5);
      g.fillColor = new Color(220, 255, 255, 240 * flash);
      g.fill();
    }
  }

  private drawStampBlast(ground: Graphics, overlay: Graphics, x: number, y: number,
    radius: number, level: number, age: number) {
    const cx = x - width / 2, cy = height / 2 - y;
    const residue = Math.min(1, (1 - age) * 2.8);
    const crater = radius * (.33 + level * .065);
    for (const [scale, tint] of [
      [1, new Color(149, 102, 76, 212 * residue)],
      [.84, new Color(80, 52, 44, 229 * residue)],
      [.62, new Color(49 - level * 9, 36 - level * 7, 35 - level * 6, 235 * residue)],
    ] as const) {
      const size = crater * scale;
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6;
        const edge = size * (1 + Math.sin(i * 4.7) * .15);
        const px = cx + Math.cos(angle) * edge;
        const py = cy + Math.sin(angle) * edge * .78 - (1 - scale) * crater * .16;
        if (i === 0) ground.moveTo(px, py);
        else ground.lineTo(px, py);
      }
      ground.close();
      ground.fillColor = tint;
      ground.fill();
    }

    const cracks = 5 + level * 3;
    for (let i = 0; i < cracks; i++) {
      const angle = i * Math.PI * 2 / cracks + .21 * Math.sin(i * 4);
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const reach = radius * (.61 + .32 * Math.abs(Math.sin(i * 8)));
      const jointX = cx + dx * reach * .68 - dy * 4;
      const jointY = cy + dy * reach * .68 + dx * 4;
      ground.moveTo(cx + dx * crater * .72, cy + dy * crater * .58);
      ground.lineTo(jointX, jointY);
      ground.lineTo(cx + dx * reach, cy + dy * reach);
      ground.moveTo(jointX, jointY);
      ground.lineTo(cx + dx * reach * .84 - dy * 11, cy + dy * reach * .84 + dx * 11);
    }
    ground.lineWidth = 1.8 + level * .9;
    ground.strokeColor = new Color(63 - level * 9, 42 - level * 7, 35 - level * 5, (191 + level * 25) * residue);
    ground.stroke();

    const blast = Math.min(1, age * 2.7);
    const fade = 1 - blast;
    if (blast < 1) {
      overlay.circle(cx, cy, radius * (.20 + .80 * (1 - fade ** 2)));
      overlay.lineWidth = 2 + fade * (2 + level);
      overlay.strokeColor = new Color(255, 169, 94, 245 * fade);
      overlay.stroke();
      overlay.circle(cx, cy, radius * (.17 + .28 * blast));
      overlay.fillColor = new Color(255, 221, 159, 200 * fade ** 3);
      overlay.fill();
    }

    for (let i = 0; i < 22 + level * 13; i++) {
      const angle = i * 2.39996;
      const flight = Math.min(1, age / (.33 + (i % 7) * .043 + level * .035));
      const reach = radius * (.28 + Math.abs(Math.sin(i * 3.7)) * .72) * (1 - (1 - flight) ** 2);
      const debris = flight < 1 ? overlay : ground;
      const px = cx + Math.cos(angle) * reach;
      const py = cy + Math.sin(angle) * reach + Math.sin(flight * Math.PI) * (15 + i % 6 * 4 + level * 11);
      const size = (2 + i % 5 + level * .6) * (1 - flight * .45);
      debris.moveTo(px - size, py);
      debris.lineTo(px + size * .4, py + size);
      debris.lineTo(px + size, py - size * .7);
      debris.close();
      debris.fillColor = i % 3 === 0 ? new Color(110, 75, 63, 255 * residue) : new Color(225, 179, 122, 245 * residue);
      debris.fill();
    }
  }

  private drawPaperBurst(g: Graphics, x: number, y: number, direction: number,
    radius: number, span: number, level: number, age: number, seed: number) {
    const palette = [[249, 246, 229], [160, 227, 251], [255, 191, 125], [235, 161, 212]];
    const forwardX = Math.cos(direction), forwardY = -Math.sin(direction);
    const originX = x - width / 2 + forwardX * 16;
    const originY = height / 2 - y + forwardY * 16;
    for (let i = 0; i < 38 + level * 14; i++) {
      const sample = (channel: number) => {
        const value = Math.sin(seed * 53.19 + i * 127.1 + channel * 311.7) * 43758.5453;
        return value - Math.floor(value);
      };
      const t = (age - sample(0) * .085) / (.76 + sample(1) * .22);
      if (t < 0 || t >= 1) continue;
      const spread = sample(2) * 2 - 1;
      const angle = direction + spread * (span * Math.PI / 360 + .15);
      const burst = 1 - (1 - t) ** 3;
      const scatter = Math.max(0, (burst - .23) / .77);
      const launch = Math.min(1, burst / .23) * (9 + sample(3) * 8);
      const reach = (radius - 26) * (.25 + sample(4) * .77) * scatter;
      const drift = Math.sin(t * 8 + sample(5) * 6) * scatter * (2 + sample(6) * 5);
      const cx = originX + forwardX * launch + Math.cos(angle) * reach - forwardY * drift;
      const cy = originY + forwardY * launch - Math.sin(angle) * reach + forwardX * drift
        + Math.sin(Math.PI * t) * (2 + sample(7) * 12);
      const spin = sample(8) * Math.PI * 2 + t * (sample(9) * 26 - 13);
      const dx = Math.cos(spin), dy = Math.sin(spin);
      const length = 1.5 + sample(10) * 3.5, halfWidth = .5 + Math.abs(Math.sin(spin)) * 1.4;
      g.moveTo(cx - dx * length - dy * halfWidth, cy - dy * length + dx * halfWidth);
      g.lineTo(cx + dx * length - dy * halfWidth, cy + dy * length + dx * halfWidth);
      g.lineTo(cx + dx * length + dy * halfWidth, cy + dy * length - dx * halfWidth);
      g.lineTo(cx - dx * length + dy * halfWidth, cy - dy * length - dx * halfWidth);
      g.close();
      const [r, green, b] = sample(11) < level * .22 ? palette[1 + Math.floor(sample(12) * 3)] : palette[0];
      g.fillColor = new Color(r, green, b, 248 * Math.min(1, (1 - t) * 2));
      g.fill();
    }
  }

  private drawCoffeeSteps(g: Graphics, x: number, y: number, distance: number, facing: number, slow: number) {
    const phase = (distance * 5.5) % 1;
    const cx = x - width / 2, cy = height / 2 - y;
    g.ellipse(cx, cy, 10 + slow * 13, 4 + Math.sin(phase * Math.PI) * 2);
    g.fillColor = new Color(87, 41, 23, 214);
    g.fill();

    const foot = (phase < .5 ? -1 : 1) * 5;
    const step = (phase * 2) % 1;
    const lift = Math.sin(step * Math.PI);
    for (const offset of [-3, 2]) {
      g.lineWidth = 2 + slow * 3;
      g.strokeColor = new Color(235, 151, 84, 235 * lift);
      g.moveTo(cx + foot + offset - facing * (5 + slow * 16) * lift, cy - 2);
      g.quadraticCurveTo(cx + foot + offset - facing * 4, cy - 1,
        cx + foot + offset, cy + lift * (3 + slow * 5));
      g.stroke();
    }
    const splash = Math.min(1, step * 2.2);
    const arc = Math.sin(splash * Math.PI);
    for (let i = 0; i < Math.round(4 + slow * 9); i++) {
      const side = i % 2 ? -1 : 1;
      const reach = 5 + splash * (6 + i * 1.5 + slow * 8);
      g.ellipse(cx + foot + side * reach, cy + arc * (3 + i % 3 * 2 + slow * 4),
        2.5 * (1 - splash) + .5, 1.5 * (1 - splash) + .5);
    }
    g.fillColor = new Color(255, 183, 107, 245 * (1 - splash));
    g.fill();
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
    if (this.weaponCase) {
      const metrics = battle.enemies.map((enemy, index) =>
        (index + 1) + ':' + enemy.hp + '/' + Math.max(0, (enemy.stunUntil ?? 0) - battle.clock).toFixed(2));
      this.label(this.textLayer, 'weapon-case',
        '开发验证 生命/眩晕秒  ' + metrics.join('   ') + '   时间 ' + battle.clock.toFixed(2), 560, 62, 14);
    }
    if (this.enemyCase) {
      this.box(this.controlsInk, 230, 49, 660, 24, new Color(29, 34, 43, 230));
      const metrics = battle.enemies.map(enemy =>
        (enemy.type === 'blame-shifter' ? '锅' : '员工') + ':' + enemy.hp +
        (enemy.blamePan ? '/在途→' + (enemy.blamePan.target.spawnOrder + 1) : '/空闲'));
      const text = '开发验证 ' + metrics.join('  ') + ' 在途锅 ' + battle.blamePans.length + ' 时间 ' + battle.clock.toFixed(2);
      this.label(this.textLayer, 'enemy-case', text, 560, 62, 13);
      if (DEV && game.canvas) {
        game.canvas.setAttribute('aria-label', text);
        game.canvas.setAttribute('data-enemy-case', this.paused ? 'paused' : 'running');
      }
    }
    if (this.progressCase) {
      const enemy = battle.enemies[0];
      const phase = enemy?.chaserPhase === 'sprint' ? '冲刺' : enemy?.chaserPhase === 'rest' ? '休息'
        : enemy ? '入场' : '已离场';
      const remaining = Math.max(0, (enemy?.chaserUntil ?? 0) - battle.clock);
      this.box(this.controlsInk, 265, 49, 590, 24, new Color(29, 34, 43, 230));
      this.label(this.textLayer, 'progress-case', phase + ' ' + remaining.toFixed(2) +
        ' 秒    生命 ' + (enemy?.hp ?? 0) + '    时间 ' + battle.clock.toFixed(2), 560, 62, 13);
    }
    const entities: Entity[] = [];
    const transients: Entity[] = [];
    for (const stain of battle.coffeeStains) {
      const alpha = Math.min(1, (stain.expiresAt - battle.clock) / .25);
      const age = battle.clock - stain.createdAt;
      const x = centerX(stain.x), y = centerY(stain.y);
      const angle = Math.atan2(stain.dy, stain.dx), radius = stain.radius * cell;
      if (age > 0) this.drawCoffeePuddle(ground, x, y, angle, radius, age, alpha, stain.shapePhase);
      if (age < .28) this.drawCoffeeSpray(overlay, x, y, angle, radius, age / .28, stain.level);
    }
    for (const object of battle.obstacles) {
      const art = 'furniture/' + object.type;
      const visualHeight = this.frames.get(art)!.originalSize.height / 2;
      const x = left + (object.x + object.w / 2) * cell;
      const y = top + (object.y + object.h) * cell;
      entities.push({ art, x, y,
        w: object.w * cell, h: visualHeight, anchor: 1, object });
      this.healthBar(overlay, x, y - visualHeight - 8, object.hp, object.maxHp, obstacleHealth);
    }
    for (const [x, y] of entrances)
      entities.push({ art: 'props/entrance', x: centerX(x) - 4, y: centerY(y) + 15, w: 43, h: 75, anchor: 1 });
    const goalX = this.goalScreenX();
    const goalY = this.goalScreenY();
    entities.push({ art: 'props/goal', x: goalX, y: goalY, w: 105, h: 100, anchor: 1 });
    for (const tower of battle.towers) {
      const x = centerX(tower.x + (tower.w - 1) / 2);
      const y = centerY(tower.y + (tower.h - 1) / 2);
      const time = this.visualTime + tower.x * .09 + tower.y * .17;
      const idle = time % 1.3;
      const dip = idle >= .82 && idle < 1.04;
      let pose = tower.fire > .15 ? 'fire-windup' : tower.fire > .1 ? 'fire-release'
        : tower.fire > 0 ? 'fire-recover' : dip ? 'idle-dip' : 'idle-open';
      if (tower.weapon.paper || tower.weapon.stamp || tower.weapon.chain || tower.weapon.message) pose = 'idle-open';
      if (tower.weapon.coffee) {
        pose = 'idle-open';
        const pressure = tower.fire > 0 ? 1 - tower.fire / tower.weapon.coffee.windup : 0;
        this.drawCoffeeSteam(overlay, x, y, Math.atan2(tower.aimY, tower.aimX), time, pressure);
      } else if (tower.weapon.beam) {
        pose = tower.flash ? 'fire' : tower.fire ? 'charge'
          : time % 1.8 >= 1.35 ? 'idle-glow' : 'idle-open';
        if (tower.fire) {
          const tier = tower.weapon.levels[tower.level];
          this.drawBeam(ground, beamArea(tower), 1 - tower.fire / tower.weapon.beam.windup, true, tier.glow, tower.level);
        }
      }
      const art = towerArt(tower.weapon.levels[tower.level].art, pose);
      let idleSway = pose === 'idle-dip' ? 4 * Math.sin(Math.PI * (idle - .82) / .22) : 0;
      const direction = tower.weapon.message ? 0 : Math.atan2(tower.aimY, tower.aimX);
      const kick = tower.weapon.chain ? tower.flash / .14 * 4 : tower.weapon.stamp ? tower.flash / .18 * 7 : tower.weapon.paper ? tower.flash / .16 * 4 : 0;
      if (tower.weapon.chain) idleSway = Math.sin(time * 4) * 1.2;
      if (tower.weapon.stamp) idleSway = Math.sin(time * 3) * 1.3;
      if (tower.weapon.paper) {
        idleSway = tower.fire ? Math.sin(time * 75) * 3 : Math.sin(time * 4) * 1.5;
        const pulse = tower.fire ? .8 : .35 + .25 * Math.sin(time * 4);
        const cx = x - width / 2 + Math.cos(direction) * 11;
        const cy = height / 2 - y - Math.sin(direction) * 11;
        overlay.circle(cx, cy, 2.4);
        overlay.fillColor = new Color(130, 255, 205, 255 * pulse);
        overlay.fill();
      }
      if (tower.weapon.message) {
        const pulse = .35 + .15 * Math.sin(time * 4);
        this.drawMessageBubble(overlay, x + 14, y - 19 - Math.sin(time * 3), 5 + pulse * 2, pulse);
        if (tower.flash > 0) {
          const directions = tower.messageFlashDirections;
          for (let i = 0; i < directions; i++) {
            const a = i * Math.PI * 2 / directions - Math.PI / 2;
            overlay.circle(x - width / 2 + Math.cos(a) * 20, height / 2 - y - Math.sin(a) * 20, 3 + tower.flash * 20);
          }
          overlay.fillColor = new Color(220, 255, 247, 255 * tower.flash / .12);
          overlay.fill();
        }
      }
      // Keep the base and body at the same depth while recoil moves the sprite.
      entities.push({ art: towerBase, x, y, w: cell, h: cell });
      entities.push({ art, x: x - Math.cos(direction) * kick, y: y - Math.sin(direction) * kick - (tower.weapon.message ? 2 + Math.sin(time * 3) : 0), w: cell, h: cell, depthY: y,
        angle: -direction * 180 / Math.PI + idleSway, object: tower });
    }
    const meetingCard = (x: number, y: number, alpha = 255) => {
      this.box(overlay, x - 7, y - 5, 14, 10, new Color(93, 55, 24, alpha));
      this.box(overlay, x - 6, y - 4, 12, 8, new Color(255, 214, 76, alpha));
      this.box(overlay, x - 3, y - 2, 6, 2, new Color(111, 64, 25, alpha));
      this.box(overlay, x - 3, y + 1, 4, 1, new Color(111, 64, 25, alpha));
    };
    let speechCount = 0;
    for (const enemy of battle.enemies) {
      const x = centerX(enemy.x), y = centerY(enemy.y) + 12;
      const slow = coffeeSlow(battle.coffeeStains, enemy, battle.clock);
      if (slow > 0) this.drawCoffeeSteps(overlay, x, y, enemy.distance, enemy.facing, slow);
      const walk = 'walk-0' + (1 + Math.floor(enemy.distance * 11) % 4);
      let pose = walk;
      if (enemy.blame && enemy.blamePan) {
        pose = battle.clock - enemy.blame.startedAt < .06 ? 'blame-warning'
          : Math.sin(this.visualTime * 9) > 0 ? 'blame-point' : 'blame-point-02';
      }
      if (enemy.hit > 0 && enemy.hitFeedback) {
        const { reactionFrames, reactionDuration } = enemy.hitFeedback;
        const progress = 1 - enemy.hit / reactionDuration;
        const frame = Math.min(reactionFrames.length - 1, Math.floor(progress * reactionFrames.length));
        pose = reactionFrames[frame] ?? walk;
      }
      if ((enemy.stunUntil ?? 0) > battle.clock) {
        pose = 'hit-light';
        this.drawMessageStun(overlay, x, y - 61, enemy.stunUntil - battle.clock, this.visualTime);
      }
      const calling = enemy.meetingUntil != null;
      const direction = calling ? enemy.meetingDirection : null;
      const facing = direction?.dx ? -direction.dx : enemy.facing;
      const sprinting = enemy.chaserPhase === 'sprint' && (enemy.stunUntil ?? 0) <= battle.clock;
      if (enemy.type === 'progress-chaser') {
        const resting = enemy.chaserPhase === 'rest';
        const ready = resting && enemy.chaserUntil - battle.clock <= .24 && (enemy.stunUntil ?? 0) <= battle.clock;
        const raising = sprinting || ready;
        const stepBob = resting ? 0 : Math.sin(enemy.distance * 17) * 1.5;
        if (resting && !enemy.hit && (enemy.stunUntil ?? 0) <= battle.clock) pose = 'walk-01';
        if (sprinting) {
          for (let line = 0; line < 3; line++) {
            const offset = (enemy.distance * 24 + line * 7) % 21;
            this.box(overlay, x - facing * (24 + offset) - 4, y - 8 - line * 8, 8, 1,
              new Color(230, 219, 190, 145 - offset * 4));
          }
        }
        this.box(overlay, x - 9 - facing * 2, y - 34 + stepBob, 14, 13, new Color(43, 69, 78));
        this.box(overlay, x - 7 - facing * 2, y - 33 + stepBob, 10, 3, new Color(84, 122, 127));
        this.box(overlay, x - 3 + facing * 2, y - 50 + stepBob, 11, 3, new Color(83, 75, 68));
        const signX = x + facing * (raising ? 15 : 10);
        const flip = resting && !ready ? Math.sin(this.visualTime * 8) : 0;
        const signY = y - (raising ? 47 : 28) + stepBob + flip;
        const signWidth = raising ? 25 : 19;
        this.box(overlay, signX - 1, signY + 8, 2, 8, new Color(102, 62, 48));
        this.box(overlay, signX - signWidth / 2, signY, signWidth, 10,
          new Color(241, 218, 172), new Color(102, 62, 48));
        this.label(this.worldLabels, 'todo-' + enemy.spawnOrder, 'TODO', signX, signY + 5,
          raising ? 8 : 6, new Color(91, 52, 38));
      }
      if (enemy.type === 'meeting-caller') {
        const reach = 20 + Math.sin(this.visualTime * 24) * 4;
        const badgeX = x - (direction?.dx ?? 0) * reach;
        const badgeY = y - 32 - (direction?.dy ?? 0) * reach;
        if (calling) {
          overlay.moveTo(x - width / 2, height / 2 - y + 29);
          overlay.lineTo(badgeX - width / 2, height / 2 - badgeY);
          overlay.strokeColor = new Color(255, 214, 76);
          overlay.lineWidth = 3;
          overlay.stroke();
        }
        meetingCard(badgeX, badgeY);
      }
      if ((enemy.meetingBoostUntil ?? 0) > battle.clock) meetingCard(x, y - 65);
      const art = enemyArt(enemy.type) + pose;
      entities.push({ art, x, y, w: enemy.type === 'blame-shifter' ? 72 : 67, h: 62, anchor: 352 / 384, facing, object: enemy,
        angle: sprinting ? -facing * 9 : (enemy.stunUntil ?? 0) > battle.clock ? Math.sin(this.visualTime * 7) * 1.5 : 0 });
      this.healthBar(overlay, x, y - 55, enemy.hp, enemy.stats.hp, enemyHealth);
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
    for (const shot of battle.projectiles) {
      if (shot.message) {
        this.drawMessageBubble(overlay, centerX(shot.x), centerY(shot.y) - 12,
          shot.size * (1 + .04 * Math.sin(this.visualTime * 18)), 1);
        for (let i = 1; i <= 3; i++) {
          overlay.circle(centerX(shot.x) - width / 2 - shot.dx * i * 6,
            height / 2 - centerY(shot.y) + 12 + shot.dy * i * 6, 3 - i * .5);
          overlay.fillColor = new Color(205, 255, 240, 120 - i * 25);
          overlay.fill();
        }
        continue;
      }
      transients.push({ art: shot.art, x: centerX(shot.x), y: centerY(shot.y),
        w: shot.size, h: shot.size, angle: shot.angle });
    }
    for (const pan of battle.blamePans) {
      const distance = Math.hypot(pan.target.x - pan.fromX, pan.target.y - pan.fromY);
      const remaining = Math.hypot(pan.target.x - pan.x, pan.target.y - pan.y);
      const progress = Math.max(0, Math.min(1, (distance - remaining) / Math.max(.01, distance - .3)));
      const lift = Math.sin(progress * Math.PI) * 22;
      const px = centerX(pan.x), py = centerY(pan.y) - 23 - lift;
      transients.push({ art: blameShifter + 'pan', x: px, y: py,
        w: 43, h: 37, angle: (battle.clock - pan.bornAt) * 420 });

    }
    for (const shell of battle.stampShells) {
      const progress = 1 - shell.left / shell.total;
      const x = centerX(shell.fromX + (shell.x - shell.fromX) * progress) - width / 2;
      const y = height / 2 - centerY(shell.fromY + (shell.y - shell.fromY) * progress);
      const lift = Math.sin(progress * Math.PI) * (24 + shell.level * 5);
      overlay.circle(x, y + lift, 6 + shell.level);
      overlay.fillColor = new Color(185, 33, 42);
      overlay.fill();
      overlay.roundRect(x - 4, y + lift - 4, 8, 8, 1);
      overlay.fillColor = new Color(255, 213, 140);
      overlay.fill();
    }
    for (const effect of battle.effects) {
      const x = centerX(effect.x), y = centerY(effect.y);
      const alpha = effect.left / effect.total;
      if (effect.type === 'down') {
        entities.push({ art: enemyArt(effect.enemyType) + 'death-03', x, y: y + 12, w: 67, h: 62, anchor: 352 / 384,
          facing: effect.facing, alpha: Math.min(1, effect.left / .24) });
      } else if (effect.type === 'meeting-invite') {
        meetingCard(centerX(effect.x + (effect.toX - effect.x) * (1 - alpha)),
          centerY(effect.y + (effect.toY - effect.y) * (1 - alpha)) - 26, 255 * alpha);
      } else if (effect.type === 'blame-contact') {
        overlay.ellipse(x - width / 2, height / 2 - y + 24, 12 + 12 * (1 - alpha), 18 + 8 * (1 - alpha));
        overlay.strokeColor = new Color(255, 182, 87, 240 * alpha);
        overlay.lineWidth = 3;
        overlay.stroke();
      } else if (effect.type === 'impact') {
        if (effect.art) transients.push({ art: effect.art, x, y, w: effect.size, h: effect.size, alpha });
        else {
          this.box(overlay, x - effect.size / 2, y - 1, effect.size, 2, new Color(165, 246, 255, 230 * alpha));
          this.box(overlay, x - 1, y - effect.size / 3, 2, effect.size * 2 / 3, new Color(240, 255, 255, 225 * alpha));
        }
      } else if (effect.type === 'message-burst') {
        this.drawMessageBurst(overlay, x, y - 12, effect.radius, effect.level, 1 - alpha);
      } else if (effect.type === 'paperclip-arc') {
        this.drawPaperclipArc(overlay, effect);
      } else if (effect.type === 'stamp-blast') {
        this.drawStampBlast(ground, overlay, x, y, effect.radius * cell, effect.level, 1 - alpha);
      } else if (effect.type === 'paper') {
        this.drawPaperBurst(overlay, x, y, Math.atan2(effect.dy, effect.dx),
          effect.radius * cell, effect.angle, effect.level, 1 - alpha, effect.seed);
      } else if (effect.type === 'coffee-hit') {
        const cx = x - width / 2, cy = height / 2 - y;
        const age = 1 - alpha;
        for (let i = 0; i < 4 + effect.level * 2; i++) {
          const angle = i * Math.PI * 2 / (4 + effect.level * 2);
          const reach = 5 + age * (12 + effect.level * 4);
          overlay.circle(cx + Math.cos(angle) * reach, cy + Math.sin(angle) * reach * .4 + 7 * Math.sin(age * Math.PI), 2 * alpha);
        }
        overlay.fillColor = new Color(255, 172, 88, 235 * alpha);
        overlay.fill();
        if (effect.level === 2) {
          overlay.ellipse(cx, cy, 8 + age * 23, 3 + age * 9);
          overlay.lineWidth = 2;
          overlay.strokeColor = new Color(255, 185, 98, 220 * alpha);
          overlay.stroke();
        }
      } else if (effect.type === 'beam') {
        this.drawBeam(overlay, effect, 1 - alpha, false, effect.glow, effect.level);
      } else if (effect.type === 'escape') {
        this.label(this.worldLabels, 'escape', '有空吗？ −1', goalX, goalY - 93, 16, red);
        this.range(overlay, goalX, goalY - 32, .45 + .55 * (1 - alpha), new Color(243, 78, 57, 115 * alpha));
      }
    }
    const drag = this.active() ? this.drag : null;
    const dragWeapon = this.dragWeapon;
    this.dragSprite.node.active = !!(drag && dragWeapon);
    if (drag && dragWeapon) {
      this.drawSprite(this.dragSprite, {
        art: towerArt(dragWeapon.levels[0].art, 'idle-open'), x: drag.x, y: drag.y,
        w: cell, h: cell,
        alpha: .62,
      });
      const tile = this.tile(drag);
      if (tile) {
        if (canPlace(battle, tile.x, tile.y, dragWeapon)) {
          this.range(ground, centerX(tile.x + (dragWeapon.w - 1) / 2),
            centerY(tile.y + (dragWeapon.h - 1) / 2), dragWeapon.levels[0].range, green);
          this.placementMarker(overlay, tile.x, tile.y, dragWeapon.w, dragWeapon.h);
        } else this.dashedFootprint(overlay, tile.x, tile.y, dragWeapon.w, dragWeapon.h, red);
      }
    }
    if (this.selected && this.active()) {
      const { x, y, w, h } = this.selected;
      this.dashedFootprint(overlay, x, y, w, h, gold, new Color(255, 210, 108, 48));
      this.range(ground, centerX(x + (w - 1) / 2), centerY(y + (h - 1) / 2),
        this.selected.weapon.levels[this.selected.level].range, green);
    }
    const priority = battle.priorityTarget;
    if (priority && this.active()) {
      if (priority.kind === 'obstacle')
        this.dashedFootprint(overlay, priority.x, priority.y, priority.w, priority.h, gold);
      const point = targetCenter(priority);
      overlay.circle(centerX(point.x) - width / 2, height / 2 - centerY(point.y), 14);
      overlay.strokeColor = gold;
      overlay.lineWidth = 2;
      overlay.stroke();
    }
    entities.sort((a, b) => (a.depthY ?? a.y) - (b.depthY ?? b.y));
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

  private drawBeam(g: Graphics, beam: ReturnType<typeof beamArea>, age: number, charging: boolean, glow: number, level: number) {
    const x = centerX(beam.x) - width / 2, y = height / 2 - centerY(beam.y);
    const length = beam.length * cell, spread = beam.width * cell;
    const fx = beam.dx, fy = -beam.dy, sx = -fy, sy = fx;
    const move = (along: number, across: number) => g.moveTo(x + fx * along + sx * across, y + fy * along + sy * across);
    const line = (along: number, across: number) => g.lineTo(x + fx * along + sx * across, y + fy * along + sy * across);
    const fill = (color: Color) => {
      g.close();
      g.fillColor = color;
      g.fill();
    };
    const band = (start: number, end: number, halfWidth: number, color: Color, offset = 0) => {
      move(start, offset - halfWidth);
      line(end, offset - halfWidth * .55);
      line(end, offset + halfWidth * .55);
      line(start, offset + halfWidth);
      fill(color);
    };
    const orb = (radius: number, color: Color) => {
      g.circle(x, y, radius);
      g.fillColor = color;
      g.fill();
    };
    if (charging) {
      band(0, length, .6 + age, new Color(102, 224, 255, 50 + 100 * age));
      orb(5 + age * 9, new Color(55, 155, 255, 70 + age * 60));
      orb(2 + age * 4, new Color(224, 255, 255, 125 + age * 120));
      const sparks = 6 + level * 3;
      for (let i = 0; i < sparks; i++) {
        const angle = i * 2 * Math.PI / sparks + age * 3;
        const radius = 24 * (1 - age) + 7;
        g.circle(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, 1.8);
      }
      g.fillColor = new Color(157, 240, 255, 180);
      g.fill();
      return;
    }

    const fade = 1 - age;
    const flash = Math.max(0, 1 - age * 3);
    band(0, length, spread * (.72 + age * .35), new Color(80, 94, 255, glow * fade * .34));
    band(0, length, spread * (.19 + flash * .24), new Color(35, 222, 255, glow * fade * .8));
    band(0, length, 1 + spread * (.035 + flash * .12), new Color(240, 255, 255, 255 * fade));
    for (let pair = 1; pair <= level; pair++) {
      const offset = spread * (.24 + pair * .19 + age * .14);
      const start = spread * (.12 + pair * .14);
      const color = pair === 1
        ? new Color(129, 238, 255, glow * fade)
        : new Color(191, 153, 255, glow * fade * .85);
      band(start, length, 1.2 + 2 * flash, color, offset);
      band(start, length, 1.2 + 2 * flash, color, -offset);
    }
    const streaks = 8 + level * 4;
    for (let i = 0; i < streaks; i++) {
      const start = length * ((i / streaks + age * .65) % 1);
      const offset = (i % 2 ? 1 : -1) * spread * (.21 + (i % 3) * .095 + age * .38);
      band(start, Math.min(length, start + 12 + 38 * fade), 1.25 * fade,
        new Color(162, 239, 255, 215 * fade), offset);
    }

    for (let i = 0; i <= level; i++) {
      const ringAge = age - i * .12;
      if (ringAge < 0) continue;
      g.circle(x, y, 8 + ringAge * spread * (.9 + level * .14));
      g.lineWidth = 1 + 2 * fade;
      g.strokeColor = new Color(95, 216, 255, glow * fade / (1 + i * .3));
      g.stroke();
    }
    if (flash > 0) {
      const radius = spread * (.35 + flash * .28 + level * .12);
      orb(radius * .65, new Color(116, 204, 255, glow * flash));
      move(-radius * .7, 0);
      line(-2, 3);
      line(0, radius);
      line(3, 3);
      line(radius * 1.6, 0);
      line(3, -3);
      line(0, -radius);
      line(-2, -3);
      fill(new Color(246, 255, 255, 255 * flash));
    }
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
    const g = this.controlsInk;
    const consoleBase = new Color(16, 42, 47);
    const edge = new Color(70, 113, 106);
    this.box(g, 0, 0, width, 44, consoleBase);
    this.box(g, 0, 42, width, 2, edge);
    for (const x of [153, 256, 397, 538]) this.box(g, x, 10, 1, 24, edge);
    this.label(this.textLayer, 'time', time, 205, 22, 23);
    this.label(this.textLayer, 'wave', '第 ' + (wave + 1) + '/' + waves.length + ' 波', 327, 22, 20);
    this.label(this.textLayer, 'wallet', String(balance), 490, 22, 26, gold);

    this.label(this.textLayer, 'defense', '工位防线', 777, 22, 16);
    const loss = this.battle.effects.find(effect => effect.type === 'escape');
    for (let i = 0; i < rules.lives; i++) {
      const color = i < lives ? new Color(113, 217, 179) : new Color(54, 82, 85);
      this.box(g, 817 + i * 30, 15, 24, 14, i === lives && loss ? new Color(239, 108, 87) : color);
    }

    this.box(g, 0, top + boardHeight, width, height - top - boardHeight, consoleBase);
    this.box(g, 0, top + boardHeight, width, 2, edge);
    this.renderShelf(balance);
    if (phase === 'ready') this.button('开始防守', 1007, 5, 102, 34, () => { startWave(this.battle); });
    if (phase === 'running') {
      this.button(this.paused ? '继续' : '暂停', 1021, 5, 88, 34, () => { this.paused = !this.paused; });
      if (nextWaveAt === null) {
        this.waveBanner(wave, clock);
      } else {
        const seconds = Math.max(1, Math.min(rules.waveBreak, Math.ceil(nextWaveAt - clock)));
        this.button('下一波 ' + seconds + ' 秒', 564, 5, 127, 34, () => { startWave(this.battle); }, !this.paused);
      }
    }
    if (this.selected?.type === 'tower' && this.active()) {
      const selected = this.selected;
      const next = selected.type === 'tower' && selected.weapon.levels[selected.level + 1];
      const layout = weaponActionLayout({
        x: left + selected.x * cell, y: top + selected.y * cell,
        w: selected.w * cell, h: selected.h * cell,
      }, { left: left + 4, right: left + boardWidth - 4, top: 48, bottom: top + boardHeight - 4 },
      { width: actionWidth, height: actionHeight, gap: actionGap });
      this.objectAction('remove', removalRefund(selected), layout.remove.x, layout.remove.y, canRemove(this.battle, selected),
        () => { if (clear(this.battle, selected)) this.selected = null; });
      if (next) this.objectAction('upgrade', next.cost, layout.upgrade.x, layout.upgrade.y, balance >= next.cost,
        () => upgrade(this.battle, selected));
    }
    if (phase === 'won' || phase === 'lost') this.drawResult(phase === 'won');
  }

  private renderShelf(balance: number) {
    const offsetX = width / 2 - shelf.x - shelf.w / 2 - this.shelfOffset;
    const offsetY = shelf.y + shelf.h / 2 - height / 2;
    this.shelfContent.setPosition(offsetX, offsetY, 0);
    this.shelfInk.clear();
    for (const { weapon, x } of inventory) {
      const price = weapon.levels[0].cost;
      const affordable = balance >= price;
      const g = this.shelfInk;
      const bottom = height / 2 - shelf.y - shelf.h;
      g.roundRect(x - width / 2, bottom, shelf.cardWidth, shelf.h, 7);
      g.fillColor = new Color(35, 71, 75);
      g.fill();
      g.roundRect(x - width / 2 + .5, bottom + .5, shelf.cardWidth - 1, shelf.h - 1, 7);
      g.strokeColor = new Color(61, 99, 99);
      g.lineWidth = 1;
      g.stroke();
      g.roundRect(x - width / 2 + 5, bottom + 4, 55, shelf.h - 8, 5);
      g.fillColor = new Color(24, 56, 62);
      g.fill();

      const name = this.label(this.shelfContent, 'inventory-' + x, weapon.name, x + 76, 589, 15,
        new Color(207, 220, 213));
      const amount = this.label(this.shelfContent, 'price-' + x, String(price), x + 94, 610, 15,
        affordable ? gold : new Color(136, 151, 148));
      name.node.getComponent(UITransform)!.setAnchorPoint(0, .5);
      amount.node.getComponent(UITransform)!.setAnchorPoint(0, .5);
    }
  }

  private goalScreenX() { return centerX(goal[0]) - 32; }
  private goalScreenY() { return centerY(goal[1]) + 26; }

  private drawResult(won: boolean) {
    const age = won ? this.visualTime - this.clockOutStartedAt : 1;
    const g = this.controlsInk;
    const enter = Math.min(1, age / .42);
    if (enter <= 0) return;
    const ease = 1 - (1 - enter) ** 3;
    this.box(g, left, top, boardWidth, boardHeight, new Color(6, 25, 30, 214 * ease));
    const panelY = 224 + 22 * (1 - ease);
    this.box(g, 350, panelY, 420, 181, new Color(18, 48, 53, 246 * ease),
      new Color(249, 209, 119, 210 * ease));
    const text = new Color(255, 246, 216, 255 * ease);
    this.label(this.textLayer, 'result', won ? '滴！准时下班' : '滴！下班失败', 560, panelY + 37, 33, text);
    this.label(this.textLayer, 'summary', '击倒 ' + this.battle.kills + ' · 漏过 ' + this.battle.escaped,
      560, panelY + 82, 21, text);
    if (enter < 1) return;
    this.button('再玩一局', 497, panelY + 112, 126, 39, () => {
      this.battle = newBattle();
      this.selected = null;
      this.paused = false;
      this.elapsed = 0;
      this.visualTime = 0;
      this.clockOutStartedAt = 0;
    });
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
    if (this.contains(point, shelf.x, shelf.y, shelf.w, shelf.h)) {
      const item = inventory.find(({ x }) => this.contains(point, x - this.shelfOffset, shelf.y, shelf.cardWidth, shelf.h));
      this.shelfGesture = { start: point, offset: this.shelfOffset, item, scrolling: false };
    }
  }

  private move(event: EventTouch) {
    this.movePointer(event.getID(), this.point(event));
  }

  private movePointer(id: number | null, point: Point) {
    if (id === null || id !== this.touchId) return;
    if (this.drag) {
      this.drag = point;
      return;
    }
    const gesture = this.shelfGesture;
    if (!gesture) return;
    const dx = point.x - gesture.start.x;
    const dy = point.y - gesture.start.y;
    if (gesture.scrolling || (Math.abs(dx) >= 9 && Math.abs(dx) > Math.abs(dy))) {
      gesture.scrolling = true;
      const desired = gesture.offset - dx;
      const edge = Math.max(0, Math.min(shelfScrollMax, desired));
      const overshoot = desired - edge;
      this.shelfOffset = edge + overshoot / (3 + Math.abs(overshoot) / shelfOverscroll);
      // With all cards visible, an edge pull can still turn into an upward deployment.
      if (shelfScrollMax > 0 || dy > -12 || -dy < Math.abs(dx)) return;
    }
    const weapon = gesture.item?.weapon;
    if (dy <= -9 && weapon && this.active() && this.battle.gold >= weapon.levels[0].cost) {
      this.drag = point;
      this.dragWeapon = weapon;
      this.selected = null;
      selectPriorityTarget(this.battle, null);
    }
  }

  private end(event: EventTouch) {
    this.release(event.getID(), this.point(event));
  }

  private release(id: number | null, point: Point) {
    if (id === null || id !== this.touchId) return;
    const dragged = this.dragWeapon;
    const fromShelf = this.shelfGesture !== null;
    this.shelfGesture = null;
    this.drag = null;
    this.dragWeapon = null;
    this.touchId = null;
    const tile = this.tile(point);
    if (dragged) {
      if (tile && this.active()) place(this.battle, tile.x, tile.y, dragged);
      return;
    }
    if (fromShelf) return;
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
    if (item?.kind === 'obstacle' || item?.hp > 0) {
      this.selected = null;
      selectPriorityTarget(this.battle, item);
      return;
    }
    selectPriorityTarget(this.battle, null);
    this.selected = item?.type === 'tower' ? item : null;
  }

  private mouseDown(event: EventMouse) {
    if (event.getButton() === EventMouse.BUTTON_LEFT) this.press(mouseId, this.point(event));
  }

  private mouseMove(event: EventMouse) {
    this.movePointer(mouseId, this.point(event));
  }

  private mouseUp(event: EventMouse) {
    if (event.getButton() === EventMouse.BUTTON_LEFT) this.release(mouseId, this.point(event));
  }

  private cancel(event: EventTouch) {
    if (event.getID() !== this.touchId) return;
    this.touchId = null;
    this.shelfGesture = null;
    this.drag = null;
    this.dragWeapon = null;
  }

  private hide() {
    this.touchId = null;
    this.shelfGesture = null;
    this.drag = null;
    this.dragWeapon = null;
    if (this.battle.phase === 'running') this.paused = true;
  }
}
