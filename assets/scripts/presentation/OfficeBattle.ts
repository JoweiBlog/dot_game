import {
  _decorator, Canvas, Color, Component, EventMouse, EventTouch, game, Game, Graphics, ImageAsset,
  input, Input, Label, Layers, Mask, Node, Rect, ResolutionPolicy, resources, Size, Sprite,
  SpriteFrame, sys, TTFFont, Tween, tween, UITransform, Vec3, view,
} from 'cc';
import {
  beamArea, blameRules, canPlace, canRemove, clear, clockOut, coffeeSlow, createEnemy, demoOffice, newBattle, place, removalRefund, rules,
  selectPriorityTarget, startWave, targetCenter, tick, upgrade, weapons,
} from '../battle/battle.js';
import { cols, rows } from '../config/office-demo.js';
import { key } from '../config/level-shared.js';
import { levelOne } from '../config/level-one.js';
import { levelTwo } from '../config/level-two.js';
import { levelThree } from '../config/level-three.js';
import { levelFour } from '../config/level-four.js';
import { DEV } from 'cc/env';
import { buildWheelSlots, wheelItemRadius } from '../ui/build-wheel-layout.js';
import { weaponActionButton, weaponActionLayout } from '../ui/weapon-action-layout.js';
import { createProgressChaserCase } from '../debug/progress-chaser-case.js';
import { createBlameShifterCase } from '../debug/blame-shifter-case.js';
import { createMessageStormCase } from '../debug/message-storm-case.js';
import { EnemySpeechBubble } from './EnemySpeechBubble';

const width = 1120;
const height = 630;
const hudButtonWidths = { start: 112, pause: 84, next: 116, exit: 88 };
const hudButtonGap = 8;
const hudButtonInset = 437;
const battleHudWidth = hudButtonInset + hudButtonWidths.pause + hudButtonWidths.next + hudButtonWidths.exit + hudButtonGap * 2 + 6;
const battleHudHeight = 44;
const menuPanel = { x: 358, y: 183, w: 404, h: 264 };
const stageCount = 10;
const progressKey = 'dot-game.cleared-stages.v2';
const seenKey = 'dot-game.seen-enemies.v1';
const stages = [levelOne, levelTwo, levelThree, levelFour];
const stageNames = ['下班前的第一课', '散会后的走廊', '下班前再确认一下', '咖啡间拐角'];
const playableDemo = { ...demoOffice, waves: demoOffice.waves.map((wave, i) => ({
  ...wave, count: [10, 14, 18][i], interval: wave.interval + 1,
})) };
const enemyGuide = {
  'office-worker': ['普通员工', '抱着文件来找你，沿走道直奔工位。', '特性：稳定行进，无主动技能。', '弱点：在直路旁集中火力。'],
  'blame-shifter': ['甩锅侠', '扛着黑锅来找人接手。', '身边有同事时，他会把这一下甩给别人。', '锅在空中时继续打他，或先清掉同事。'],
  'meeting-caller': ['拉会王', '临下班还想拉同事开会。', '特性：发出邀请，让附近同事短时加速。', '弱点：邀请前有明显预备动作。'],
  'progress-chaser': ['进度追问王', '举着待办板追问进度。', '特性：间歇冲刺，随后停步翻单。', '弱点：等她停步时集中火力。'],
} as const;
type EnemyKind = keyof typeof enemyGuide;
const weaponEffects = ['直线出针，命中首个目标', '蓄力后发出贯穿光束', '溅出的咖啡使敌人减速',
  '纸屑造成伤害与减速', '盖章造成范围伤害', '在敌人之间弹跳', '向固定方向发消息，可造成眩晕'];
const furnitureArtScale = .5;
const levelOneDoubleDeskHeight = 1.75;
const levelOneFurnitureBounds: Partial<Record<string, Rect>> = {
  'furniture/desk-double': new Rect(5, 3, 182, 88),
  'furniture/meeting-round': new Rect(28, 14, 135, 125),
};
// Each family uses a common crop so animation frames share the same scale and anchor.
const levelOneWeaponBounds: Partial<Record<string, Rect>> = {
  stapler: new Rect(15, 47, 165, 97),
  projector: new Rect(18, 40, 158, 113),
  'coffee-machine': new Rect(24, 28, 156, 135),
  shredder: new Rect(24, 30, 149, 130),
  'stamp-cannon': new Rect(21, 39, 155, 111),
  paperclip: new Rect(6, 37, 180, 118),
  'message-storm': new Rect(8, 8, 177, 177),
};
const levelOneWorkerBounds = new Rect(53, 0, 86, 165);
const levelOneShifterBounds = new Rect(24, 0, 143, 165);
const levelOneWorkerWidth = .85;
const progressChaserCanvasSize = 1.64;
const levelOneShifterWidth = 1.6;
const standardCell = 51;
const standardBoardTop = 90;
const levelOneBoardTop = 62;
const standardBoardWidth = cols * standardCell;
const standardBoardHeight = rows * standardCell;
const carpetTile = standardCell * 1.2;
const battleHudInset = 12;
const step = 1 / 60;
const inventory = [
  weapons.stapler, weapons.projector, weapons.coffeeMachine, weapons.shredder, weapons.stampCannon, weapons.paperclip, weapons.messageStorm,
];
const loadoutLimit = 6;
const loadoutCardWidth = 136;
const loadoutCardHeight = 146;
const loadoutPitch = 156;
type Weapon = (typeof inventory)[number];
type Battle = ReturnType<typeof newBattle>;
type EffectProjection = { x: (col: number) => number; y: (row: number) => number; cell: number; time: number };
const codexProjection = { x: (col: number) => 256 + (col - 9) * 56, y: (row: number) => 311 + (row - 4) * 56, cell: 56 };
const officeProps = ['desk-single', 'desk-double', 'plant-single', 'planter-short',
  'planter-long', 'meeting-long', 'meeting-round', 'cabinet-short', 'cabinet-long'];
const actor = 'enemies/office-worker/';
const blameShifter = 'enemies/blame-shifter/';
const progressChaser = 'enemies/progress-chaser/';
const enemyArt = (type: string) => type === 'blame-shifter' ? blameShifter : type === 'progress-chaser' ? progressChaser : actor;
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
const obstacleHealthShadow = new Color(22, 20, 17, 55);
const obstacleHealth = [new Color(25, 50, 74, 120), new Color(35, 104, 166, 135),
  new Color(70, 159, 235, 150), new Color(168, 228, 255, 120)];
const stapleColors = [new Color(255, 197, 93), new Color(255, 111, 50), new Color(176, 135, 255)];
const enemyHealth = [healthTrack, healthBase, healthFill, healthGloss];
const { width: actionWidth, height: actionHeight } = weaponActionButton;
const assets = new Set([
  'carpet/weave-light-vertical', 'carpet/weave-dark-horizontal',
  towerBase,
  'road/office-route-woven', 'road/level-one-woven', 'road/level-two-woven', 'road/level-three-woven', 'road/level-four-woven', 'lighting/window-sunlight',
  ...['n', 'e', 's', 'w'].map(name => 'road/arrow-' + name),
  ...officeProps.map(name => 'furniture/' + name),
  'props/entrance', 'props/goal',
  ...enemyPoses.map(pose => actor + pose),
  ...enemyPoses.map(pose => blameShifter + pose),
  ...[...enemyPoses, 'sprint-01', 'sprint-02', 'sprint-03', 'sprint-04', 'brake', 'review', 'review-turn', 'ready', 'hit-01'].map(pose => progressChaser + pose),
  ...['blame-warning', 'blame-point', 'blame-point-02', 'blame-fail', 'pan'].map(pose => blameShifter + pose),
  ...['coin', 'speech-body', 'speech-tail',
    'action-remove', 'action-upgrade', 'build-wheel-shade'].map(name => 'hud/' + name),
  'glass-0-0', 'glass-0-1', 'glass-0-2', 'glass-1-0', 'glass-1-2',
]);
for (const weapon of inventory) {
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
declare const wx: undefined | {
  getWindowInfo?: () => { windowWidth: number; windowHeight: number };
  getMenuButtonBoundingClientRect?: () => { left: number; right: number; top: number; bottom: number };
};
type Bounds = { x: number; y: number; w: number; h: number };
type Entity = { art: string; x: number; y: number; w: number; h: number; depthY?: number; anchor?: number; facing?: number; alpha?: number; angle?: number; stretch?: boolean; object?: object };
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
  private loadout: Weapon[] = [];
  private loadoutUI: { stage: number; belt: Node; cards: Map<Weapon, Node>; ink: Graphics } | null = null;
  private loadoutOffset = 0;
  private loadoutSwipeOffset: number | null = null;
  private buildTile: Point | null = null;
  private buildOpenedAt = 0;
  private buildControls: Control[] = [];
  private pointerStart: Point | null = null;
  private pointerMoved = false;
  private exitPrompt = false;
  private pausedBeforeExit = false;
  private buildWheel!: Node;
  private buildShade!: Sprite;
  private buildIcons: Sprite[] = [];
  private touchId: number | null = null;
  private paused = false;
  private elapsed = 0;
  private visualTime = 0;
  private clockOutStartedAt = 0;
  private ready = false;
  private root!: Node;
  private menu: Node | null = null;
  private clearedStages = new Set<number>();
  private selectedStage = 0;
  private firstClear = false;
  private seen = new Set<EnemyKind>();
  private enemyIntro: EnemyKind | null = null;
  private introArt!: Sprite;
  private codexPreview: { enemies: Sprite[]; weapon?: Sprite; effects: Sprite[]; content: Node;
    ground: Graphics; ink: Graphics; kind: EnemyKind; battle?: Battle; elapsed: number; strides: number[] } | null = null;
  private glass!: Node;
  private menuControls: Control[] = [];
  private pressedMenuControl: Control | undefined;
  private scenery!: Node;
  private groundInk!: Graphics;
  private actors!: Node;
  private worldInk!: Graphics;
  private worldLabels!: Node;
  private speechLayer!: Node;
  private controlsInk!: Graphics;
  private textLayer!: Node;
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

  private content!: Node;
  private safeContentWidth = width;
  private safeHudLeft = 0;
  private rebuildMenuLayout: (() => void) | null = null;

  private get sideSpace() { return (this.safeContentWidth - width) / 2; }

  private get loadoutBelt() {
    return { x: 72 - this.sideSpace, y: 312, w: 976 + this.sideSpace * 2, h: 194 };
  }

  private loadoutSlotX(index: number) {
    return 156 - this.sideSpace + index * (808 + this.sideSpace * 2) / (loadoutLimit - 1);
  }

  private refreshScreenLayout() {
    const previousWidth = this.safeContentWidth;
    this.layoutScreen();
    if (Math.abs(this.safeContentWidth - previousWidth) < .5 || !this.rebuildMenuLayout) return;
    this.touchId = null;
    this.pointerStart = null;
    this.pressedMenuControl = undefined;
    this.rebuildMenuLayout();
  }
  private backdrop!: Graphics;
  private officeSurround!: Node;
  private openingArt!: Sprite;

  private get formalBattle() { return stages.some(level => level === this.battle.level); }

  private get fullBleedBattle() { return this.ready && this.formalBattle; }

  private get grid() { return this.battle.level.grid; }
  private get cell() { return this.grid?.cell ?? standardCell; }
  private get boardWidth() { return this.grid ? this.grid.cols * this.cell : standardBoardWidth; }
  private get boardHeight() { return this.grid ? this.grid.rows * this.cell : standardBoardHeight; }

  private get boardTop() { return this.formalBattle ? levelOneBoardTop : standardBoardTop; }
  private get boardBottom() { return this.boardTop + this.boardHeight; }

  private get hudHeight() { return battleHudHeight; }
  private get boardLeft() { return (width - this.boardWidth) / 2; }

  private centerX(x: number) { return this.boardLeft + (x + .5) * this.cell; }

  private centerY(y: number) { return this.boardTop + (y + .5) * this.cell; }

  private layoutScreen() {
    const visible = view.getVisibleSize();
    if (visible.width <= 0 || visible.height <= 0) return;
    const safe = sys.getSafeAreaRect(false);
    const clamp = (value: number, limit: number) => Math.max(0, Math.min(limit, value));
    let left = clamp(safe.x, visible.width), right = clamp(safe.xMax, visible.width);
    let bottom = clamp(safe.y, visible.height), top = clamp(safe.yMax, visible.height);
    if (right <= left || top <= bottom) {
      left = bottom = 0;
      right = visible.width;
      top = visible.height;
    }

    const frameHeight = this.fullBleedBattle ? this.boardBottom : height;
    const frameWidth = this.fullBleedBattle ? this.boardWidth : width;
    let scale = 0;
    if (sys.platform === sys.Platform.WECHAT_GAME && typeof wx !== 'undefined') {
      const window = wx.getWindowInfo?.();
      const button = wx.getMenuButtonBoundingClientRect?.();
      if (window && window.windowWidth > 0 && window.windowHeight > 0) {
        const sx = visible.width / window.windowWidth, sy = visible.height / window.windowHeight;
        // Keep primary content inside the device safe area with a small edge gap.
        const edgePadding = this.fullBleedBattle ? 3 : 6;
        left += edgePadding * sx;
        right -= edgePadding * sx;
        bottom = Math.max(bottom + 4 * sy, 12 * sy);
        const validButton = button && button.right > button.left && button.bottom > button.top;
        const capsuleBottom = validButton ? button.bottom : 44;
        const bodyTop = Math.min(top, visible.height - (capsuleBottom + 6) * sy);
        const availableWidth = this.fullBleedBattle ? visible.width : right - left;
        const battleScale = Math.min(availableWidth / frameWidth, (top - bottom) / frameHeight,
          (bodyTop - bottom) / (frameHeight - battleHudHeight));
        // Leave space for WeChat's gamepad shortcut to the left of the capsule.
        const hudRight = validButton ? Math.min(right, (button.left - 62) * sx) : left;
        if (this.ready && battleScale > 0 && left + (battleHudInset + battleHudWidth) * battleScale <= hudRight) {
          scale = battleScale;
          top = bottom + frameHeight * scale;
        } else {
          top = bodyTop;
        }
      }
    }
    const availableWidth = this.fullBleedBattle ? visible.width : right - left;
    if (!scale) scale = Math.min(availableWidth / frameWidth, (top - bottom) / frameHeight);
    if (scale > 0) {
      this.safeContentWidth = sys.platform === sys.Platform.WECHAT_GAME ? (right - left) / scale : width;
      this.safeHudLeft = width / 2 + (left - visible.width / 2) / scale;
      this.content.setScale(scale, scale, 1);
      const frameTop = this.fullBleedBattle ? bottom + frameHeight * scale : top;
      this.content.setPosition(this.fullBleedBattle ? 0 : (left + right - visible.width) / 2,
        (bottom + frameTop - visible.height + (frameHeight - height) * scale) / 2);
    }
    this.backdrop.clear();
    this.box(this.backdrop, (width - visible.width) / 2, (height - visible.height) / 2,
      visible.width, visible.height, new Color(15, 32, 35));
    if (this.glass) this.glass.active = !this.fullBleedBattle;
    this.officeSurround.active = this.fullBleedBattle && scale > 0;
    if (this.officeSurround.active) this.drawOfficeSurround(visible.width, visible.height, scale);
    if (this.openingArt.node.active) {
      const cover = Math.max(visible.width / width, visible.height / height);
      this.drawSprite(this.openingArt, { art: 'hud/menu-background', x: width / 2, y: height / 2,
        w: width * cover, h: height * cover }, true);
    }
  }

  private drawOfficeSurround(screenWidth: number, screenHeight: number, scale: number) {
    for (const child of this.officeSurround.children.slice()) {
      child.removeFromParent();
      child.destroy();
    }
    const screenLeft = (width - screenWidth) / 2;
    const screenTop = (height - screenHeight) / 2;
    const screenRight = screenLeft + screenWidth;
    const screenBottom = screenTop + screenHeight;
    const projectY = (y: number) => height / 2 - this.content.position.y + (y - height / 2) * scale;
    const wallTop = projectY(this.hudHeight), floorTop = projectY(this.boardTop);
    const tileSize = carpetTile * scale;
    const firstColumn = Math.floor(-screenWidth / (2 * tileSize));

    this.box(this.backdrop, screenLeft, screenTop, screenWidth, wallTop - screenTop, new Color(16, 42, 47));
    this.stamp(this.officeSurround, 'glass-0-1', width / 2, (wallTop + floorTop) / 2,
      screenWidth, floorTop - wallTop, true);

    for (let row = 0, y = floorTop; y < screenBottom; row++, y += tileSize) {
      for (let col = firstColumn, x = width / 2 + col * tileSize; x < screenRight; col++, x += tileSize) {
        this.stamp(this.officeSurround, this.carpetArt(row, col),
          x + tileSize / 2, y + tileSize / 2, tileSize, tileSize, true);
      }
    }
  }

  private carpetArt(row: number, col: number) {
    return (row + col) % 2 === 0 ? 'carpet/weave-light-vertical' : 'carpet/weave-dark-horizontal';
  }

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
    view.setDesignResolutionSize(width, height, ResolutionPolicy.FIXED_HEIGHT);
    this.backdrop = this.child(this.node, '全屏底色').addComponent(Graphics);
    this.officeSurround = this.child(this.node, '首关全屏地毯及玻璃墙');
    this.openingArt = this.sprite(this.node, '全屏开场背景');
    this.openingArt.node.active = false;
    this.content = this.child(this.node, '安全区域内容');
    this.layoutScreen();
    view.on('design-resolution-changed', this.refreshScreenLayout, this);
    game.on(Game.EVENT_SHOW, this.refreshScreenLayout, this);
    this.root = this.child(this.content, 'OfficeBattle');
    this.root.getComponent(UITransform)!.setContentSize(width, height);
    this.scenery = this.child(this.root, '地面及道路');
    this.groundInk = this.child(this.root, '地面交互').addComponent(Graphics);
    this.actors = this.child(this.root, '纵深实体');
    this.worldInk = this.child(this.root, '战斗反馈').addComponent(Graphics);
    this.worldLabels = this.child(this.root, '场景文字');
    const frame = this.glass = this.child(this.root, '外围玻璃');
    this.speechLayer = this.child(this.root, '敌人台词');
    this.buildShade = this.sprite(this.root, '建造柔边阴影');
    this.buildShade.node.active = false;
    this.controlsInk = this.child(this.root, '战斗界面').addComponent(Graphics);
    this.textLayer = this.child(this.root, '界面内容');
    this.buildWheel = this.child(this.root, '建造武器轮');
    this.buildWheel.active = false;
    this.buildIcons = Array.from({ length: loadoutLimit }, () => this.sprite(this.buildWheel, '武器图标'));
    this.introArt = this.sprite(this.root, '敌人行动预览');
    this.introArt.node.active = false;
    this.label(this.textLayer, 'loading', '正在加载办公室…', width / 2, height / 2, 26);
    try {
      const showMenu = !this.enemyCase && !this.progressCase && !this.weaponCase;
      // Creator's WeChat bundle can lower spread to Array.concat, which does not expand a Set.
      const requiredArt = Array.from(assets);
      if (showMenu) requiredArt.push('hud/menu-background', 'hud/menu-frost');
      const artReady = Promise.all(requiredArt.map(name => new Promise<void>((resolve, reject) => {
        resources.load('office/' + name, ImageAsset, (error, image) => {
          if (error) return reject(new Error(name + ': ' + error.message));
          if (this.isValid) {
            const frame = SpriteFrame.createWithImage(image);
            this.frames.set(name, frame);
            let bounds = levelOneFurnitureBounds[name];
            if (name.includes('/topdown/')) bounds = levelOneWeaponBounds[name.split('/')[1]];
            if ((name.startsWith(actor) || name.startsWith(blameShifter)) && /\/(walk-0[1-4]|hit-01|hit-light|blame-warning|blame-point|blame-point-02)$/.test(name)) {
              bounds = name.startsWith(blameShifter) ? levelOneShifterBounds : levelOneWorkerBounds;
            }
            if (bounds) {
              const trimmed = frame.clone();
              trimmed.reset({ rect: bounds, originalSize: new Size(bounds.width, bounds.height) });
              this.frames.set(name + '-trimmed', trimmed);
            }
          }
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
      if (showMenu) {
        this.root.active = false;
        this.loadProgress();
        try { for (const kind of (sys.localStorage.getItem(seenKey) ?? '').split(',')) {
          if (Object.prototype.hasOwnProperty.call(enemyGuide, kind)) this.seen.add(kind as EnemyKind);
        } } catch (error) { console.warn(error); }
        this.buildMenu();
      } else {
        this.enterBattle();
      }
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

  private buildMenu(resetOpen = false, resetFailed = false) {
    const menu = this.menu = this.child(this.content, '游戏菜单');
    const { x, y, w, h } = menuPanel;
    this.openingArt.node.active = true;
    this.layoutScreen();
    this.stamp(menu, 'hud/menu-frost', x + w / 2, y + h / 2, w, h, true);
    const ink = this.child(menu, '菜单按钮').addComponent(Graphics);
    this.label(menu, 'menuTitle', '滴！下班', width / 2, 245, 44);
    const start = { x: 448, y: 282, w: 224, h: 46 };
    this.box(ink, start.x, start.y, start.w, start.h, gold);
    this.label(menu, 'menuStart', '开始游戏', width / 2, 305, 25, new Color(34, 25, 22));
    const help = { x: 448, y: 337, w: 224, h: 38 };
    this.box(ink, help.x, help.y, help.w, help.h, new Color(24, 34, 49, 175));
    this.label(menu, 'menuHelp', '玩法说明', width / 2, 356, 20);
    const hint = this.label(menu, 'menuHint', '点空地，再点武器，准备好后开始防守', width / 2, 399, 17);
    hint.node.active = false;
    this.menuControls = [
      { ...start, action: () => this.buildStageSelect() },
      { ...help, action: () => { hint.node.active = !hint.node.active; } },
    ];
    for (const [i, title] of ['武器图鉴', '敌人图鉴'].entries()) {
      const entry = { x: 24 + i * 134, y: 562, w: 122, h: 44 };
      this.box(ink, entry.x, entry.y, entry.w, entry.h, new Color(16, 42, 47, 236));
      this.label(menu, 'codexEntry' + i, title, entry.x + 61, 584, 20);
      this.menuControls.push({ ...entry, action: () => this.buildCodex(i === 0) });
    }
    const reset = { x: 952, y: 562, w: 144, h: 44 };
    this.box(ink, reset.x, reset.y, reset.w, reset.h, new Color(16, 42, 47, 236));
    this.label(menu, 'menuReset', '数据重置', 1024, 584, 20);
    this.menuControls.push({ ...reset, action: () => this.showResetMenu() });
    if (!resetOpen) return;

    const overlay = this.child(menu, '数据重置确认');
    const modal = overlay.addComponent(Graphics);
    this.box(modal, 0, 0, width, height, new Color(9, 19, 22, 176));
    this.box(modal, 324, 205, 472, 220, new Color(19, 48, 51), new Color(115, 147, 130));
    this.label(overlay, 'resetTitle', '重置游戏数据？', 560, 247, 28);
    this.label(overlay, 'resetHint', resetFailed ? '重置失败，请重试' : '通关、武器解锁和遇敌记录将清空', 560, 300, 20);
    const cancel = { x: 403, y: 350, w: 132, h: 44 };
    const confirm = { x: 585, y: 350, w: 132, h: 44 };
    this.box(modal, cancel.x, cancel.y, cancel.w, cancel.h, new Color(35, 71, 75));
    this.box(modal, confirm.x, confirm.y, confirm.w, confirm.h, gold);
    this.label(overlay, 'resetCancel', '取消', 469, 372, 20);
    this.label(overlay, 'resetConfirm', '确认重置', 651, 372, 20, new Color(31, 33, 26));
    this.menuControls = [
      { ...cancel, action: () => { this.clearMenu(); this.buildMenu(); } },
      { ...confirm, action: () => this.resetGameData() },
    ];
  }

  private showResetMenu(failed = false) {
    this.clearMenu();
    this.buildMenu(true, failed);
  }

  private resetGameData() {
    try {
      sys.localStorage.removeItem(seenKey);
      sys.localStorage.removeItem(progressKey);
    } catch (error) {
      console.warn('Unable to reset game progress', error);
      this.showResetMenu(true);
      return;
    }
    this.clearedStages.clear();
    this.seen.clear();
    this.loadout = [];
    this.selectedStage = 0;
    this.resetBattle();
    this.clearMenu();
    this.buildMenu();
  }

  private clearMenu() {
    this.rebuildMenuLayout = null;
    if (!this.menu) return;
    for (const [id, label] of Object.entries(this.labels)) {
      for (let parent = label.node.parent; parent; parent = parent.parent) {
        if (parent !== this.menu) continue;
        delete this.labels[id];
        break;
      }
    }
    if (this.loadoutUI) {
      for (const card of this.loadoutUI.cards.values()) Tween.stopAllByTarget(card);
      this.loadoutUI = null;
    }
    this.loadoutSwipeOffset = null;
    this.codexPreview = null;
    this.openingArt.node.active = false;
    this.menu.destroy();
    this.menu = null;
    this.menuControls = [];
  }

  private buildCodex(weaponBook: boolean, detail?: number, level = 0) {
    this.clearMenu();
    this.rebuildMenuLayout = () => this.buildCodex(weaponBook, detail, level);
    const menu = this.menu = this.child(this.content, weaponBook ? '武器图鉴' : '敌人图鉴');
    const g = this.child(menu, '图鉴面板').addComponent(Graphics);
    this.box(g, 0, 0, width, height, new Color(15, 32, 35));
    this.label(menu, 'codexTitle', weaponBook ? '武器图鉴' : '敌人图鉴', 560, 62, 34);
    const back = { x: 28 - this.sideSpace, y: 28, w: 112, h: 43 };
    this.box(g, back.x, back.y, back.w, back.h, new Color(35, 71, 75));
    this.label(menu, 'codexBack', '返回', back.x + back.w / 2, 50, 20);
    this.menuControls = [{ ...back, action: () => { this.clearMenu(); this.buildMenu(); } }];
    const enemies = Object.keys(enemyGuide) as EnemyKind[];
    const count = weaponBook ? inventory.length : enemies.length;
    if (detail === undefined) {
      for (let i = 0; i < count; i++) {
        const cardWidth = (this.safeContentWidth - 200 - 3 * 24) / 4;
        const x = 100 - this.sideSpace + (i % 4) * (cardWidth + 24);
        const y = 120 + Math.floor(i / 4) * 214;
        const weapon = inventory[i];
        const kind = enemies[i];
        this.box(g, x, y, cardWidth, 178, new Color(29, 57, 61));
        this.stamp(menu, weaponBook ? towerArt(weapon.levels[0].art, 'idle-open') : enemyArt(kind) + 'walk-01',
          x + cardWidth / 2, y + 68, 100, 100);
        this.label(menu, 'codexName' + i, weaponBook ? weapon.name : enemyGuide[kind][0], x + cardWidth / 2, y + 141, 22);
        this.menuControls.push({ x, y, w: cardWidth, h: 178, action: () => this.buildCodex(weaponBook, i) });
      }
      return;
    }
    this.menuControls[0].action = () => this.buildCodex(weaponBook);
    const weapon = inventory[detail];
    const kind = enemies[detail];
    this.box(g, 188, 150, 744, 355, new Color(23, 52, 55), gold);
    const previewBounds = { x: 210, y: 184, w: 264, h: 247 };
    const { x, y, w, h } = previewBounds;
    this.box(g, x, y, w, h, new Color(15, 36, 39));
    const viewport = this.child(menu, '图鉴演示裁切区域');
    this.at(viewport, x + w / 2, y + h / 2);
    viewport.getComponent(UITransform)!.setContentSize(w, h);
    viewport.addComponent(Mask);
    const content = this.child(viewport, '图鉴演示内容');
    // Keep preview drawing in the same design coordinates as the rest of the menu.
    content.setPosition(-viewport.position.x, -viewport.position.y);
    const ground = this.child(content, '演示地面特效').addComponent(Graphics);
    const enemiesShown = weaponBook && this.codexShowsPair(weapon, level) ? 2 : 1;
    const preview = this.codexPreview = {
      kind: weaponBook ? 'office-worker' : kind,
      enemies: Array.from({ length: enemiesShown }, () => this.sprite(content, '演示敌人')),
      weapon: weaponBook ? this.sprite(content, '演示武器') : undefined,
      ground, ink: this.child(content, '演示反馈').addComponent(Graphics),
      content, effects: [], elapsed: 0, strides: Array(enemiesShown).fill(0),
      battle: weaponBook ? this.createWeaponPreview(weapon, level) : undefined,
    };
    this.renderCodexPreview(preview, 0);
    if (weaponBook) {
      this.label(menu, 'codexDetail', weapon.name, 653, 212, 31);
      const tier = weapon.levels[level] as { damage?: number; cycle?: number; range: number };
      const cooldown = tier.cycle ?? ('cooldown' in weapon ? weapon.cooldown : 'coffee' in weapon ? weapon.coffee.cycle : undefined);
      const damage = tier.damage === undefined ? '按技能结算' : String(tier.damage);
      this.label(menu, 'codexDamage', '伤害 ' + damage + '    感应半径 ' + tier.range, 653, 278, 21);
      this.label(menu, 'codexSpeed', cooldown === undefined ? '攻速随技能结算' : '攻击间隔 ' + cooldown + ' 秒', 653, 327, 21);
      this.label(menu, 'codexEffect', weaponEffects[detail], 653, 379, 20);
      this.label(menu, 'codexUnlock', this.weaponUnlocked(weapon) ? '已解锁' : '未解锁', 653, 435, 20, gold);
      for (let i = 0; i < weapon.levels.length; i++) {
        const button = { x: 222 + i * 82, y: 444, w: 74, h: 37 };
        this.box(g, button.x, button.y, button.w, button.h, i === level ? gold : new Color(40, 70, 70));
        this.label(menu, 'previewLevel' + i, 'V' + (i + 1), button.x + 37, button.y + 18, 19, i === level ? ink : cream);
        this.menuControls.push({ ...button, action: () => this.buildCodex(true, detail, i) });
      }
    } else {
      for (const [i, line] of enemyGuide[kind].entries()) this.label(menu, 'codexEnemy' + i, line, 652, 212 + i * 54, i ? 20 : 31);
      this.label(menu, 'codexEnemyAttack', '到达工位时扣除一段防线', 652, 440, 19, gold);
    }
  }

  private codexShowsPair(weapon: Weapon, level: number) {
    return weapon !== weapons.stapler && (weapon !== weapons.messageStorm || level === 2);
  }

  private createWeaponPreview(weapon: Weapon, level: number) {
    const starts = this.codexShowsPair(weapon, level) ? [10.4, 11.15] : [10.9];
    const paths = starts.map(x => [[x, 4], [15, 4]]);
    const lengths = starts.map(x => [15 - x]);
    const demo = newBattle({ ...levelOne, grid: { cols: 14, rows: 9, cell: codexProjection.cell },
      paths, lengths, routeTotals: lengths.map(([length]) => length), createTiles: () => new Map([[key(9, 4), 'free']]),
      waves: [{ title: '', count: starts.length, interval: 1, hp: 999, speed: 0, reward: 0 }] });
    place(demo, 9, 4, weapon);
    demo.towers[0].level = level;
    startWave(demo);
    // The codex starts with the whole demonstration group already in position.
    demo.enemies = starts.map((_, route) => createEnemy(demo.level, demo.level.waves[0], route, 'office-worker', route, demo.clock));
    demo.spawned = demo.waveSpawned = demo.enemies.length;
    return demo;
  }

  private renderCodexPreview(preview: NonNullable<OfficeBattle['codexPreview']>, dt: number) {
    preview.elapsed += dt;
    if (!preview.battle || !preview.weapon) {
      this.drawWalkPreview(preview.enemies[0], preview.kind, 265, 418, 310, preview.elapsed);
      return;
    }
    const tower = preview.battle.towers[0];
    if (preview.elapsed >= 7) {
      preview.elapsed = 0;
      preview.strides.fill(0);
      preview.battle = this.createWeaponPreview(tower.weapon, tower.level);
    }
    const { battle, ink: overlay, ground } = preview;
    if (dt > 0) tick(battle, dt);
    const projection = { ...codexProjection, time: battle.clock };
    ground.clear();
    overlay.clear();
    const liveTower = battle.towers[0];
    this.drawSprite(preview.weapon, this.towerBody(liveTower, battle, ground, overlay, projection, true));
    for (const [i, sprite] of preview.enemies.entries()) {
      const enemy = battle.enemies[i];
      sprite.node.active = !!enemy;
      if (!enemy) continue;
      const x = projection.x(enemy.x), y = projection.y(enemy.y) + 23;
      const slow = coffeeSlow(battle.coffeeStains, enemy, battle.clock);
      const paperLevel = enemy.paperSlowUntil.reduce((tier, until, index) => until > battle.clock ? index : tier, -1);
      const remainingStun = (enemy.stunUntil ?? 0) - battle.clock;
      if (remainingStun <= 0 && enemy.hit <= 0) {
        const paperSlow = weapons.shredder.levels[paperLevel]?.slow ?? 0;
        preview.strides[i] += dt * 9 * (1 - Math.max(slow, paperSlow));
      }
      if (slow > 0 && remainingStun <= 0) this.drawCoffeeSteps(overlay, x, y, preview.strides[i] / 11, -1, slow);
      const walk = enemyPoses[Math.floor(preview.strides[i]) % 4];
      const pose = this.enemyReactionPose(enemy, walk);
      const art = actor + pose + '-trimmed';
      if (remainingStun > 0) this.drawMessageStun(overlay, x, y - 65, remainingStun, battle.clock);
      this.drawSprite(sprite, { art, x, y, w: 36, h: 69, anchor: 352 / 384, facing: -1,
        angle: remainingStun > 0 ? Math.sin(battle.clock * 7) * 1.5 : 0 });
      this.healthBar(overlay, x, y - 68, enemy.hp, enemy.stats.hp, enemyHealth);
    }
    const transients: Entity[] = [];
    this.drawWeaponEffects(ground, overlay, battle, projection, transients);
    for (const [i, entity] of transients.entries()) {
      const sprite = preview.effects[i] ??= this.sprite(preview.content, '演示特效贴图');
      sprite.node.active = true;
      this.drawSprite(sprite, entity);
    }
    for (let i = transients.length; i < preview.effects.length; i++) preview.effects[i].node.active = false;
  }

  private enemyReactionPose(enemy: Battle['enemies'][number], fallback: string) {
    return enemy.hit > 0 ? 'hit-01' : fallback;
  }

  private drawWalkPreview(sprite: Sprite, kind: EnemyKind, leftEdge: number, rightEdge: number, y: number, elapsed: number) {
    const phase = elapsed % 4 / 4;
    this.drawSprite(sprite, { art: enemyArt(kind) + enemyPoses[Math.floor(elapsed * 9) % 4],
      x: leftEdge + (rightEdge - leftEdge) * phase, y, w: 118, h: 146,
      alpha: Math.min(1, phase * 10, (1 - phase) * 10) });
  }

  private weaponUnlocked(weapon: Weapon) {
    return weapon === weapons.stapler || stages.some((level, index) => this.clearedStages.has(index + 1) && level.reward && weapons[level.reward as keyof typeof weapons] === weapon);
  }

  private stageAllowsWeapon(stage: number, weapon: Weapon) {
    if (stage === 4 && weapon === weapons.coffeeMachine) return true;
    return stage === -1 || (stage >= 2
      ? weapon === weapons.stapler || weapon === weapons.projector : this.weaponUnlocked(weapon));
  }

  private buildStageSelect() {
    this.clearMenu();
    this.ready = false;
    this.root.active = false;
    this.layoutScreen();
    this.rebuildMenuLayout = () => this.buildStageSelect();
    const menu = this.menu = this.child(this.content, '选择关卡');
    const g = this.child(menu, '关卡卡片').addComponent(Graphics);
    const consoleBase = new Color(16, 42, 47);
    const consoleEdge = new Color(70, 113, 106);
    this.box(g, 0, 0, width, height, new Color(15, 32, 35));
    this.box(g, -this.sideSpace, 0, this.safeContentWidth, 44, consoleBase);
    this.box(g, -this.sideSpace, 42, this.safeContentWidth, 1, consoleEdge);
    this.box(g, -this.sideSpace, 582, this.safeContentWidth, 48, consoleBase);
    this.box(g, -this.sideSpace, 582, this.safeContentWidth, 2, consoleEdge);
    const back = { x: 18 - this.sideSpace, y: 6, w: 100, h: 32 };
    this.box(g, back.x, back.y, back.w, back.h, new Color(35, 71, 75));
    this.label(menu, 'stageBack', '返回', back.x + back.w / 2, 22, 19);
    this.label(menu, 'stageTitle', '选择关卡', width / 2, 22, 24);
    this.label(menu, 'stageProgress', `已通关  ${this.clearedStages.size} / ${stageCount}`, 1000 + this.sideSpace, 22, 21, gold);
    this.menuControls = [{ ...back, action: () => { this.clearMenu(); this.buildMenu(); } }];
    const cardWidth = (this.safeContentWidth - 80 - 4 * 15) / 5;
    for (let stage = 1; stage <= stageCount; stage++) {
      const cleared = this.clearedStages.has(stage);
      const unlocked = stage <= stages.length;
      const card = { x: 40 - this.sideSpace + ((stage - 1) % 5) * (cardWidth + 15), y: 76 + Math.floor((stage - 1) / 5) * 250, w: cardWidth, h: 226 };
      const { x, y, w, h } = card;
      const accent = unlocked ? gold : cleared ? new Color(113, 217, 179) : new Color(151, 171, 168);
      this.box(g, x, y, w, h, unlocked ? new Color(43, 67, 62) : new Color(30, 50, 53));
      this.box(g, x, y, w, 3, unlocked || cleared ? accent : consoleEdge);
      this.label(menu, 'stageNumber' + stage, String(stage).padStart(2, '0'), x + w / 2, y + 42, 38, accent);
      if (stages[stage - 1]) {
        this.label(menu, 'stageName' + stage, stageNames[stage - 1], x + w / 2, y + 78, 17, accent);
        this.drawStageRoute(g, { x: x + 12, y: y + 96, w: w - 24, h: 76 }, cleared || unlocked, stages[stage - 1]);
      }
      this.label(menu, 'stageState' + stage, cleared ? '已通关 · 重玩' : unlocked ? '开始挑战' : '待开放',
        x + w / 2, y + 199, 20, accent);
      if (cleared || unlocked) this.menuControls.push({ ...card, action: () => { this.loadout = []; this.buildLoadout(stage); } });
    }
    const demo = { x: 872 + this.sideSpace, y: 590, w: 208, h: 32 };
    this.box(g, demo.x, demo.y, demo.w, demo.h, new Color(35, 71, 75));
    this.label(menu, 'stageDemo', '演示关', demo.x + demo.w / 2, 606, 20);
    this.menuControls.push({ ...demo, action: () => { this.loadout = []; this.buildLoadout(-1); } });
    this.label(menu, 'stageHint', '通关后解锁下一关，已通关关卡可重玩', width / 2, 605, 20, new Color(207, 220, 213));
  }

  private buildLoadout(stage: number) {
    this.clearMenu();
    this.ready = false;
    this.root.active = false;
    this.layoutScreen();
    this.rebuildMenuLayout = () => this.buildLoadout(stage);
    const menu = this.menu = this.child(this.content, '选择武器');
    const g = this.child(menu, '配装底板').addComponent(Graphics);
    this.box(g, 0, 0, width, height, new Color(15, 32, 35));
    this.box(g, -this.sideSpace, 0, this.safeContentWidth, 76, new Color(16, 42, 47));
    this.box(g, -this.sideSpace, 75, this.safeContentWidth, 1, new Color(69, 108, 99));
    const back = { x: 32 - this.sideSpace, y: 19, w: 108, h: 40 };
    this.box(g, back.x, back.y, back.w, back.h, new Color(35, 71, 75));
    this.label(menu, 'loadoutBack', '返回', back.x + back.w / 2, 39, 20);
    this.label(menu, 'loadoutTitle', '选择本局武器', 560, 38, 32);
    this.label(menu, 'loadoutChosen', '本局携带', 118 - this.sideSpace, 111, 20);
    this.label(menu, 'loadoutBeltHint', inventory.length * loadoutPitch > this.loadoutBelt.w ? '左右滑动浏览，点击武器加入' : '点击武器加入',
      222 - this.sideSpace, 290, 19);
    for (let i = 0; i < loadoutLimit; i++) {
      this.box(g, this.loadoutSlotX(i) - 69, 132, loadoutCardWidth + 2, 134,
        new Color(25, 49, 49), new Color(45, 76, 72));
    }

    const { x, y, w, h } = this.loadoutBelt;
    this.box(g, x, y, w, h, new Color(10, 24, 27));
    this.box(g, x, y + 5, w, 4, new Color(62, 90, 79));
    this.box(g, x, y + h - 12, w, 5, new Color(62, 90, 79));
    for (let tick = x + 18; tick < x + w - 5; tick += 34) {
      this.box(g, tick, y + h - 13, 12, 1, new Color(119, 137, 110));
    }
    const belt = this.child(menu, '传送带裁切区域');
    this.at(belt, x + w / 2, y + h / 2);
    belt.getComponent(UITransform)!.setContentSize(w, h);
    belt.addComponent(Mask);
    const cards = new Map<Weapon, Node>();
    for (const [i, weapon] of inventory.entries()) {
      const available = this.stageAllowsWeapon(stage, weapon);
      const card = this.child(belt, '武器卡片');
      const cardInk = card.addComponent(Graphics);
      this.box(cardInk, (width - loadoutCardWidth) / 2, (height - loadoutCardHeight) / 2,
        loadoutCardWidth, loadoutCardHeight, available ? new Color(29, 56, 56) : new Color(24, 42, 43));
      const art = this.stamp(card, towerArt(weapon.levels[0].art, 'idle-open'),
        width / 2, height / 2 - 22, 98, 76);
      if (!available) art.color = new Color(0, 0, 0, 182);
      if (available) this.label(card, 'loadoutWeapon' + i, weapon.name, width / 2, height / 2 + 26, 17);
      this.label(card, 'loadoutStatus' + i, available ? String(weapon.levels[0].cost) : '未解锁',
        width / 2, height / 2 + 50, 17, available ? gold : new Color(152, 170, 165));
      cards.set(weapon, card);
    }
    const ink = this.child(menu, '配装操作底板').addComponent(Graphics);
    this.loadoutUI = { stage, belt, cards, ink };
    this.loadoutOffset = 0;
    this.menuControls = [
      { ...back, action: () => this.buildStageSelect() },
      { x: 432, y: 550, w: 256, h: 52, action: () => { if (this.loadout.length) this.enterBattle(stage); } },
    ];
    this.layoutLoadout(false);
  }

  private layoutLoadout(animate: boolean) {
    const ui = this.loadoutUI;
    if (!ui || !this.menu) return;
    const remaining = inventory.filter(weapon => !this.loadout.includes(weapon));
    const { w } = this.loadoutBelt;
    const trackWidth = remaining.length * loadoutPitch;
    this.loadoutOffset = Math.max(0, Math.min(this.loadoutOffset, trackWidth - w));
    const inset = Math.max(0, (w - trackWidth) / 2);
    for (const [weapon, card] of ui.cards) {
      const slot = this.loadout.indexOf(weapon);
      const chosen = slot >= 0;
      const parent = chosen ? this.menu : ui.belt;
      const target = chosen
        ? new Vec3(this.loadoutSlotX(slot) - width / 2, height / 2 - 199)
        : new Vec3(-w / 2 + inset + (remaining.indexOf(weapon) + .5) * loadoutPitch - this.loadoutOffset, 0);
      const scale = chosen ? .88 : 1;
      Tween.stopAllByTarget(card);
      const returning = animate && card.parent === this.menu && !chosen;
      if (returning) {
        const destination = target.clone().add(ui.belt.position);
        tween(card).to(.22, { position: destination, scale: new Vec3(scale, scale, 1) }, { easing: 'quadOut' })
          .call(() => card.setParent(ui.belt, true)).start();
        continue;
      }
      if (card.parent !== parent) card.setParent(parent, true);
      if (animate) {
        tween(card).to(.22, { position: target, scale: new Vec3(scale, scale, 1) }, { easing: 'quadOut' }).start();
      } else {
        card.setPosition(target);
        card.setScale(scale, scale, 1);
      }
    }
    ui.ink.clear();
    const hasSelection = this.loadout.length > 0;
    this.box(ui.ink, 432, 550, 256, 52, hasSelection ? gold : new Color(58, 78, 73));
    this.label(this.menu, 'loadoutConfirm', '开始游戏', 560, 576, 24, hasSelection ? ink : cream);
    this.label(this.menu, 'loadoutCount', `已选 ${this.loadout.length} / ${loadoutLimit}`, 958 + this.sideSpace, 111, 21, gold);
  }

  private toggleLoadoutAt(point: Point) {
    const ui = this.loadoutUI;
    if (!ui || !this.menu) return;
    const menuTransform = this.menu.getComponent(UITransform)!;
    const { x, y, w, h } = this.loadoutBelt;
    for (const [weapon, card] of ui.cards) {
      const chosen = this.loadout.includes(weapon);
      if (!chosen && !this.contains(point, x, y, w, h)) continue;
      const pos = menuTransform.convertToNodeSpaceAR(card.worldPosition);
      const cardW = loadoutCardWidth * card.scale.x;
      const cardH = loadoutCardHeight * card.scale.y;
      if (!this.contains(point, width / 2 + pos.x - cardW / 2, height / 2 - pos.y - cardH / 2, cardW, cardH)) continue;
      if (chosen) this.loadout = this.loadout.filter(item => item !== weapon);
      else if (this.loadout.length < loadoutLimit && this.stageAllowsWeapon(ui.stage, weapon)) this.loadout.push(weapon);
      else return;
      this.layoutLoadout(true);
      return;
    }
  }

  private drawStageRoute(g: Graphics, bounds: Bounds, playable: boolean, level: (typeof stages)[number]) {
    const { x, y, w, h } = bounds;
    this.box(g, x, y, w, h, new Color(18, 37, 40));
    const { cols, rows } = level.grid;
    const scale = Math.min((w - 24) / cols, (h - 16) / rows);
    const originX = x + (w - (cols - 1) * scale) / 2 - width / 2;
    const originY = height / 2 - y - (h - (rows - 1) * scale) / 2;
    g.lineWidth = 3;
    g.lineJoin = Graphics.LineJoin.ROUND;
    g.lineCap = Graphics.LineCap.ROUND;
    g.strokeColor = playable ? new Color(203, 212, 178) : new Color(132, 158, 153);
    for (const [[startX, startY], ...points] of level.paths) {
      g.moveTo(originX + startX * scale, originY - startY * scale);
      for (const [col, row] of points) g.lineTo(originX + col * scale, originY - row * scale);
      g.stroke();
    }
    g.fillColor = new Color(119, 213, 185);
    for (const [col, row] of level.entrances) {
      g.circle(originX + col * scale, originY - row * scale, 3.5);
      g.fill();
    }
    g.fillColor = playable ? gold : new Color(202, 184, 140);
    g.rect(originX + level.goal[0] * scale - 3.5, originY - level.goal[1] * scale - 3.5, 7, 7);
    g.fill();
  }

  private loadProgress() {
    try {
      const stored = JSON.parse(sys.localStorage.getItem(progressKey) ?? '[]');
      if (Array.isArray(stored)) {
        this.clearedStages = new Set(stored.filter(stage => Number.isInteger(stage) && stage >= 1 && stage <= stages.length));
      } else if (Number.isInteger(stored) && stored >= 0 && stored <= stages.length) {
        // Earlier saves stored the number of consecutive stages cleared.
        this.clearedStages = new Set(Array.from({ length: stored }, (_, index) => index + 1));
      }
    } catch (error) {
      console.warn('Unable to read stage progress', error);
    }
  }

  private recordClear() {
    if (this.selectedStage < 1 || this.selectedStage > stages.length || this.clearedStages.has(this.selectedStage)) return;
    this.firstClear = true;
    this.clearedStages.add(this.selectedStage);
    try {
      sys.localStorage.setItem(progressKey, JSON.stringify([...this.clearedStages]));
    } catch (error) {
      console.warn('Unable to save stage progress', error);
    }
  }

  private resetBattle() {
    this.battle = newBattle(this.selectedStage === -1 ? playableDemo : stages[this.selectedStage - 1] ?? demoOffice);
    this.firstClear = false;
    this.enemyIntro = null;
    this.selected = null;
    this.paused = false;
    this.elapsed = 0;
    this.visualTime = 0;
    this.clockOutStartedAt = 0;
    this.buildTile = null;
    this.buildOpenedAt = this.visualTime;
    this.exitPrompt = false;
  }

  private enterBattle(stage = 0) {
    this.clearMenu();
    if (stage !== 0) {
      this.selectedStage = stage;
      this.resetBattle();
      this.buildMap(this.glass);
    }
    this.root.active = true;
    this.ready = true;
    this.layoutScreen();
    this.render();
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
    view.off('design-resolution-changed', this.refreshScreenLayout, this);
    game.off(Game.EVENT_SHOW, this.refreshScreenLayout, this);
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
    if (this.codexPreview) this.renderCodexPreview(this.codexPreview, Math.min(dt, .05));
    if (!this.ready) return;
    if (!this.paused && !this.enemyIntro) {
      const delta = Math.min(dt, .1);
      this.visualTime += delta;
      this.elapsed += delta;
      while (this.elapsed >= step) {
        tick(this.battle, step);
        this.elapsed -= step;
        if (this.selectedStage > 0) {
          const newcomer = this.battle.enemies.find(enemy => !this.seen.has(enemy.type as EnemyKind));
          if (newcomer) {
            this.enemyIntro = newcomer.type as EnemyKind;
            this.elapsed = 0;
            break;
          }
        }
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
    if (this.battle.phase === 'clockout') {
      clockOut(this.battle);
      this.recordClear();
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
    for (const child of [...this.scenery.children, ...frame.children]) {
      child.removeFromParent();
      child.destroy();
    }
    for (let row = 0; !this.formalBattle && row * carpetTile < this.boardHeight; row++) {
      const y = row * carpetTile;
      const h = Math.min(carpetTile, this.boardHeight - y);
      for (let col = 0; col * carpetTile < this.boardWidth; col++) {
        const x = col * carpetTile;
        const w = Math.min(carpetTile, this.boardWidth - x);
        this.stamp(this.scenery, this.carpetArt(row, col), this.boardLeft + x + w / 2, this.boardTop + y + h / 2, w, h, true);
      }
    }
    this.buildRoad();
    this.stamp(this.scenery, 'lighting/window-sunlight', this.boardLeft + this.boardWidth / 2, this.boardTop + this.boardHeight / 2,
      this.boardWidth, this.boardHeight, true);
    const xs = [0, this.boardLeft, this.boardLeft + this.boardWidth, width];
    const ys = [battleHudHeight, this.boardTop, this.boardBottom];
    for (let r = 0; !this.formalBattle && r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        if (r === 1 && c === 1) continue;
        this.stamp(frame, 'glass-' + r + '-' + c, (xs[c] + xs[c + 1]) / 2, (ys[r] + ys[r + 1]) / 2,
          xs[c + 1] - xs[c], ys[r + 1] - ys[r], true);
      }
    }
    if (!this.textLayer.getChildByName('hud/coin')) {
      this.stamp(this.textLayer, 'hud/coin', 124, 22, 29, 29);
    }

  }

  private buildRoad() {
    const art = this.battle.level === levelOne ? 'road/level-one-woven'
      : this.battle.level === levelTwo ? 'road/level-two-woven'
        : this.battle.level === levelThree ? 'road/level-three-woven'
        : this.battle.level === levelFour ? 'road/level-four-woven' : 'road/office-route-woven';
    this.stamp(this.scenery, art, this.boardLeft + this.boardWidth / 2, this.boardTop + this.boardHeight / 2,
      this.boardWidth, this.boardHeight, true);
    const arrowPositions = new Set<string>();
    for (const path of this.battle.level.paths) {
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
          this.stamp(this.scenery, 'road/arrow-' + direction, this.centerX(arrowX), this.centerY(arrowY), 43, 43, true);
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

  private healthBar(g: Graphics, x: number, y: number, hp: number, maxHp: number, palette: Color[], scale = 1, shadow = healthShadow) {
    const barWidth = 32 * scale;
    const barHeight = 7 * scale;
    const left = x - width / 2 - barWidth / 2;
    const bottom = height / 2 - y - barHeight;
    const fillWidth = (barWidth - 3 * scale) * Math.min(1, Math.max(0, hp / maxHp));
    const capsule = (px: number, py: number, w: number, h: number, color: Color) => {
      g.roundRect(px, py, w, h, Math.min(w, h) / 2);
      g.fillColor = color;
      g.fill();
    };

    capsule(left + .8 * scale, bottom - scale, barWidth, barHeight, shadow);
    capsule(left, bottom, barWidth, barHeight, palette[0]);
    if (fillWidth <= 0) return;
    capsule(left + 1.5 * scale, bottom + 1.25 * scale, fillWidth, 4.5 * scale, palette[1]);
    capsule(left + 1.5 * scale, bottom + 2 * scale, fillWidth, 3.75 * scale, palette[2]);
    if (fillWidth > 3 * scale)
      capsule(left + 2.5 * scale, bottom + 4.1 * scale, fillWidth - 2 * scale, scale, palette[3]);
  }

  private hudPlate(g: Graphics, x: number, y: number, w: number, h: number, cut: number, fill: Color, edge: Color) {
    const l = x - width / 2, r = l + w;
    const t = height / 2 - y, b = t - h;
    g.moveTo(l + cut, t);
    g.lineTo(r - cut, t);
    g.lineTo(r, t - cut);
    g.lineTo(r, b + cut);
    g.lineTo(r - cut, b);
    g.lineTo(l + cut, b);
    g.lineTo(l, b + cut);
    g.lineTo(l, t - cut);
    g.close();
    g.fillColor = fill;
    g.fill();
    g.strokeColor = edge;
    g.lineWidth = 1;
    g.stroke();
  }

  private button(text: string, x: number, y: number, w: number, h: number, action: () => void, enabled = true,
    hudStyle?: 'primary' | 'neutral') {
    const g = this.controlsInk;
    let textColor = ink;
    if (hudStyle) {
      const primary = enabled && hudStyle === 'primary';
      const fill = primary ? new Color(248, 224, 174)
        : enabled ? new Color(184, 187, 155) : new Color(125, 139, 117);
      this.hudPlate(g, x, y + 3, w, h - 4, 3, new Color(5, 23, 27), new Color(5, 23, 27));
      this.hudPlate(g, x, y + 1, w, h - 4, 3, fill, primary ? new Color(179, 143, 91) : new Color(85, 110, 97));
      this.box(g, x + 4, y + 3, w - 8, 1, new Color(255, 247, 218, primary ? 210 : 100));
      this.box(g, x + 3, y + h - 5, w - 6, 2, new Color(55, 62, 48, 72));
      textColor = new Color(16, 42, 45);
    } else {
      this.box(g, x, y, w, h, enabled ? cream : new Color(146, 151, 131), ink);
    }
    this.label(this.textLayer, 'button-' + text.split(' ')[0], text, x + w / 2, y + h / 2, hudStyle ? 20 : 17, textColor);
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
    const chipX = x + 36 - width / 2;
    const chipY = height / 2 - cy - 13;
    g.roundRect(chipX, chipY, actionWidth - 36, 26, 9);
    g.fillColor = new Color(39, 34, 25, enabled ? 246 : 165);
    g.fill();
    sprites.icon.node.active = true;
    sprites.coin.node.active = true;
    this.drawSprite(sprites.icon, { art: 'hud/action-' + kind, x: x + actionHeight / 2, y: cy, w: actionHeight, h: actionHeight, alpha });
    this.drawSprite(sprites.coin, { art: 'hud/coin', x: x + actionWidth - 14, y: cy, w: 14, h: 14, alpha });
    const amount = (kind === 'remove' ? '+' : '−') + price;
    this.label(this.textLayer, 'action-price-' + kind, amount, x + 66, cy, 18,
      enabled ? (kind === 'remove' ? refundGreen : cream) : new Color(211, 195, 160));
    this.controls.push({ x, y, w: actionWidth, h: actionHeight, action: enabled ? action : undefined });
  }

  private drawCoffeePuddle(g: Graphics, x: number, y: number, angle: number,
    radius: number, halfAngle: number, age: number, alpha: number, shapePhase: number) {
    const cx = x - width / 2, cy = height / 2 - y;
    const growth = .35 + .65 * (1 - Math.max(0, 1 - age / .23) ** 2);
    const reach = radius * growth;
    const point = (direction: number, distance: number) => ({
      x: cx + Math.cos(direction) * distance,
      y: cy - Math.sin(direction) * distance,
    });
    const edgeDistance = (t: number) => reach * (
      .82 + .15 * Math.sin(t * 22 + shapePhase) + .09 * Math.sin(t * 43 - shapePhase * 2)
    );
    const outline = [
      ...Array.from({ length: 19 }, (_, i) => {
        const t = i / 18;
        const direction = angle + halfAngle * (2 * t - 1) * (.89 + .06 * Math.sin(shapePhase + t * 5));
        return point(direction, edgeDistance(t));
      }),
      point(angle + halfAngle, reach * .31),
      point(angle + halfAngle * .42, reach * .11),
      point(angle - halfAngle * .56, reach * .23),
      point(angle - halfAngle, reach * .42),
    ];
    const last = outline[outline.length - 1];
    g.moveTo((last.x + outline[0].x) / 2, (last.y + outline[0].y) / 2);
    for (const [i, p] of outline.entries()) {
      const next = outline[(i + 1) % outline.length];
      g.quadraticCurveTo(p.x, p.y, (p.x + next.x) / 2, (p.y + next.y) / 2);
    }
    g.close();
    g.fillColor = new Color(111, 47, 22, 161 * alpha);
    g.fill();
    g.lineWidth = 2 * growth;
    g.strokeColor = new Color(232, 151, 75, 148 * alpha);
    g.stroke();

    for (let i = 0; i < 9; i++) {
      const t = (i + .5) / 9;
      const direction = angle + halfAngle * (2 * t - 1);
      const p = point(direction, edgeDistance(t) * (1.03 + .08 * Math.sin(i * 6 + shapePhase)));
      g.ellipse(p.x, p.y, (2 + i % 4) * growth, (1.4 + i % 3) * growth);
    }
    g.fillColor = new Color(171, 88, 37, 155 * alpha);
    g.fill();

    for (let i = 0; i < 15; i++) {
      const t = .5 + .46 * Math.sin(i * 2.4 + shapePhase);
      const p = point(angle + halfAngle * (2 * t - 1) * .82, edgeDistance(t) * (.32 + (i % 5) * .11));
      const elapsed = age - i * .043;
      if (elapsed < 0) continue;
      const phase = (elapsed * (.98 + i % 4 * .24)) % 1;
      const size = (2.2 + (i % 5) * 1.05) * growth;
      if (phase < .69) {
        const bubble = size * (.24 + .76 * phase / .69);
        g.circle(p.x, p.y, bubble);
        g.fillColor = new Color(220, 154, 91, 132 * alpha);
        g.fill();
        g.circle(p.x - bubble * .28, p.y + bubble * .36, bubble * .26);
        g.fillColor = new Color(255, 235, 188, 221 * alpha);
        g.fill();
      } else {
        const pop = (phase - .69) / .31;
        g.ellipse(p.x, p.y, size * (1 + pop * .75), size * (.60 + pop * .45));
        g.lineWidth = 1.4;
        g.strokeColor = new Color(255, 203, 143, 185 * alpha * (1 - pop));
        g.stroke();
      }
    }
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

  private drawCoffeeSpray(g: Graphics, x: number, y: number, angle: number, radius: number, halfAngle: number, progress: number, level: number, shapePhase: number) {
    const fade = 1 - progress;
    const expansion = 1 - fade ** 3;
    const cx = x - width / 2, cy = height / 2 - y;
    const burst = Math.max(0, 1 - progress / .64);
    for (let i = 0; i < 5 + level; i++) {
      const spread = Math.sin(i * 2.4 + shapePhase);
      const direction = angle + halfAngle * spread * .86;
      const reach = radius * (.46 + (i % 4) * .16) * expansion;
      const dx = Math.cos(direction), dy = -Math.sin(direction);
      for (let layer = 0; layer < 2; layer++) {
        g.moveTo(cx + dx * reach * progress * .70, cy + dy * reach * progress * .70);
        g.quadraticCurveTo(cx + dx * reach * .63 + dy * spread * 9,
          cy + dy * reach * .63 + 12 * fade, cx + dx * reach, cy + dy * reach);
        g.lineWidth = (layer === 0 ? 11 + level * 2 : 3.5) * burst + .4;
        g.strokeColor = layer === 0 ? new Color(144, 60, 21, 222 * burst)
          : new Color(255, 189, 88, 252 * burst);
        g.stroke();
      }
    }
    for (let i = 0; i < 22 + level * 8; i++) {
      const direction = angle + halfAngle * Math.sin(i * 2.4 + shapePhase) * .97;
      const travel = radius * (.35 + (i % 7) * .105) * (.09 + .91 * expansion);
      const dx = Math.cos(direction), dy = -Math.sin(direction);
      const lift = Math.sin(progress * Math.PI) * (i % 5) * 5;
      const px = cx + dx * travel, py = cy + dy * travel + lift;
      const tail = Math.min(travel, (13 + i % 5 * 6) * fade);
      const size = (2.4 + i % 4 * 1.15) * fade;
      g.lineWidth = size + .5;
      g.strokeColor = new Color(206, 90 + i % 3 * 34, 33, 245 * fade);
      g.moveTo(px - dx * tail, py - dy * tail - lift * .3);
      g.lineTo(px, py);
      g.stroke();
      g.circle(px, py, size);
      g.fillColor = new Color(249, 160 + i % 3 * 26, 71 + i % 3 * 28, 252 * fade);
      g.fill();
      g.circle(px - size * .22, py + size * .28, size * .39);
      g.fillColor = new Color(255, 243, 190, 250 * fade);
      g.fill();
    }
    g.circle(cx, cy, (7 + 4 * level) * fade);
    g.fillColor = new Color(255, 238, 183, 241 * fade);
    g.fill();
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

  private towerBody(tower: Battle['towers'][number], battle: Battle, ground: Graphics, overlay: Graphics,
    projection: EffectProjection, firstLevel: boolean): Entity {
    const x = projection.x(tower.x + (tower.w - 1) / 2);
    const y = projection.y(tower.y + (tower.h - 1) / 2);
    const time = projection.time + tower.x * .09 + tower.y * .17;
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
        this.drawBeam(ground, beamArea(tower, battle.level.grid), 1 - tower.fire / tower.weapon.beam.windup, true, tier.glow, tower.level, projection);
      }
    }
    const sourceArt = towerArt(tower.weapon.levels[tower.level].art, pose);
    const art = firstLevel && this.frames.has(sourceArt + '-trimmed') ? sourceArt + '-trimmed' : sourceArt;
    const towerWidth = firstLevel ? tower.w * projection.cell : standardCell;
    const towerSize = this.frames.get(art)!.originalSize;
    const towerHeight = firstLevel ? towerWidth * towerSize.height / towerSize.width : standardCell;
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
    return { art, x: x - Math.cos(direction) * kick, y: y - Math.sin(direction) * kick -
      (tower.weapon.message ? 2 + Math.sin(time * 3) : 0), w: towerWidth, h: towerHeight, depthY: y,
      angle: -direction * 180 / Math.PI + idleSway, object: tower };
  }

  private drawWeaponEffects(ground: Graphics, overlay: Graphics, battle: Battle,
    projection: EffectProjection, transients: Entity[]) {
    for (const stain of battle.coffeeStains) {
      const alpha = Math.min(1, (stain.expiresAt - battle.clock) / .25);
      const age = battle.clock - stain.createdAt;
      const x = projection.x(stain.x), y = projection.y(stain.y);
      const angle = Math.atan2(stain.dy, stain.dx), radius = stain.radius * projection.cell;
      const halfAngle = Math.acos(stain.halfAngleCos);
      if (age > 0) this.drawCoffeePuddle(ground, x, y, angle, radius, halfAngle, age, alpha, stain.shapePhase);
      if (age < .38) this.drawCoffeeSpray(overlay, x, y, angle, radius, halfAngle, age / .38, stain.level, stain.shapePhase);
    }
    for (const shot of battle.projectiles) {
      if (shot.message) {
        this.drawMessageBubble(overlay, projection.x(shot.x), projection.y(shot.y) - 12,
          shot.size * (1 + .04 * Math.sin(projection.time * 18)), 1);
        for (let i = 1; i <= 3; i++) {
          overlay.circle(projection.x(shot.x) - width / 2 - shot.dx * i * 6,
            height / 2 - projection.y(shot.y) + 12 + shot.dy * i * 6, 3 - i * .5);
          overlay.fillColor = new Color(205, 255, 240, 120 - i * 25);
          overlay.fill();
        }
        continue;
      }
      if (shot.stapleLevel !== undefined) {
        this.drawStaple(overlay, projection.x(shot.x), projection.y(shot.y), shot.dx, shot.dy,
          shot.stapleLevel, Math.hypot(shot.x - shot.fromX, shot.y - shot.fromY) * projection.cell);
        continue;
      }
      transients.push({ art: shot.art, x: projection.x(shot.x), y: projection.y(shot.y),
        w: shot.size, h: shot.size, angle: shot.angle });
    }
    for (const shell of battle.stampShells) {
      const progress = 1 - shell.left / shell.total;
      const x = projection.x(shell.fromX + (shell.x - shell.fromX) * progress) - width / 2;
      const y = height / 2 - projection.y(shell.fromY + (shell.y - shell.fromY) * progress);
      const lift = Math.sin(progress * Math.PI) * (24 + shell.level * 5);
      overlay.circle(x, y + lift, 6 + shell.level);
      overlay.fillColor = new Color(185, 33, 42);
      overlay.fill();
      overlay.roundRect(x - 4, y + lift - 4, 8, 8, 1);
      overlay.fillColor = new Color(255, 213, 140);
      overlay.fill();
    }
    for (const effect of battle.effects) {
      const x = projection.x(effect.x), y = projection.y(effect.y);
      const alpha = effect.left / effect.total;
      if (effect.type === 'staple-muzzle' || (effect.type === 'impact' && effect.stapleLevel !== undefined)) {
        this.drawStapleEffect(overlay, x, y, effect);
      } else if (effect.type === 'impact') {
        if (effect.art) transients.push({ art: effect.art, x, y, w: effect.size, h: effect.size, alpha });
        else {
          this.box(overlay, x - effect.size / 2, y - 1, effect.size, 2, new Color(165, 246, 255, 230 * alpha));
          this.box(overlay, x - 1, y - effect.size / 3, 2, effect.size * 2 / 3, new Color(240, 255, 255, 225 * alpha));
        }
      } else if (effect.type === 'message-burst') {
        this.drawMessageBurst(overlay, x, y - 12, effect.radius, effect.level, 1 - alpha, projection.cell);
      } else if (effect.type === 'paperclip-arc') {
        this.drawPaperclipArc(overlay, effect, projection);
      } else if (effect.type === 'stamp-blast') {
        this.drawStampBlast(ground, overlay, x, y, effect.radius * projection.cell, effect.level, 1 - alpha);
      } else if (effect.type === 'paper') {
        this.drawPaperBurst(overlay, x, y, Math.atan2(effect.dy, effect.dx),
          effect.radius * projection.cell, effect.angle, effect.level, 1 - alpha, effect.seed);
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
        this.drawBeam(overlay, effect, 1 - alpha, false, effect.glow, effect.level, projection);
      }
    }
  }

  private drawStaple(g: Graphics, x: number, y: number, dx: number, dy: number, level: number, traveled: number) {
    const cx = x - width / 2, cy = height / 2 - y;
    const tail = Math.min(traveled, [29, 42, 62][level]);
    const spread = [4, 5, 5][level];
    const accent = stapleColors[level];
    const point = (along: number, across: number) =>
      [cx + dx * along - dy * across, cy - dy * along - dx * across] as const;
    if (tail > 0) {
      for (const side of [-1, 1]) {
        g.moveTo(...point(-tail, side * (spread + 3)));
        g.lineTo(...point(0, side * spread));
      }
      g.lineWidth = 6 + level;
      g.strokeColor = new Color(accent.r, accent.g, accent.b, 60);
      g.stroke();
      for (const side of [-1, 1]) {
        g.moveTo(...point(-tail * .87, side * (spread + 3)));
        g.lineTo(...point(0, side * spread));
      }
      g.lineWidth = 2;
      g.strokeColor = accent;
      g.stroke();
    }
    const staple = (weight: number, color: Color) => {
      g.moveTo(...point(-7 - level, -spread));
      g.lineTo(...point(4, -spread));
      g.lineTo(...point(4, spread));
      g.lineTo(...point(-7 - level, spread));
      g.lineWidth = weight;
      g.strokeColor = color;
      g.stroke();
    };
    staple(5, new Color(53, 57, 88));
    staple(2.6, new Color(249, 251, 255));
  }

  private drawStapleEffect(g: Graphics, x: number, y: number, effect: {
    type: string; stapleLevel: number; dx?: number; dy?: number; left: number; total: number;
  }) {
    const level = effect.stapleLevel;
    const flash = effect.type === 'staple-muzzle';
    const opacity = effect.left / effect.total, age = 1 - opacity;
    const cx = x - width / 2, cy = height / 2 - y;
    const accent = stapleColors[level];
    const radius = (flash ? 13 : 23) + level * 8;
    const direction = Math.atan2(-(effect.dy ?? 0), effect.dx ?? 1);
    if (!flash && level > 0) {
      for (let ring = 0; ring < level; ring++) {
        g.circle(cx, cy, (5 + age * radius) * (1 - .27 * ring));
        g.lineWidth = (ring ? 1.4 : 2.7) * opacity;
        g.strokeColor = new Color(accent.r, accent.g, accent.b, 175 * opacity);
        g.stroke();
      }
    }
    if (level === 2) {
      for (const side of [-1, 1]) {
        const angle = direction + side * (flash ? .55 : 1.85);
        const reach = 11 + age * radius;
        const ux = Math.cos(angle), uy = Math.sin(angle);
        g.moveTo(cx, cy);
        g.lineTo(cx + ux * reach * .4 - uy * 5, cy + uy * reach * .4 + ux * 5);
        g.lineTo(cx + ux * reach * .65 + uy * 5, cy + uy * reach * .65 - ux * 5);
        g.lineTo(cx + ux * reach, cy + uy * reach);
      }
      g.lineWidth = 1.8;
      g.strokeColor = new Color(164, 249, 255, 240 * opacity);
      g.stroke();
    }
    const rays = (flash ? 5 : 7) + level * 2;
    for (let i = 0; i < rays; i++) {
      const angle = flash ? direction + (i / (rays - 1) - .5) * 2.2 : .3 + i * Math.PI * 2 / rays;
      const reach = radius * (i % 2 ? .72 : 1);
      const distance = 2 + age * reach;
      const tip = distance + (7 + level * 2) * opacity;
      const ux = Math.cos(angle), uy = Math.sin(angle);
      const shard = (i % 3 ? 1.3 : 3.2) * opacity;
      g.moveTo(cx + ux * distance - uy * shard, cy + uy * distance + ux * shard);
      g.lineTo(cx + ux * tip, cy + uy * tip);
      g.lineTo(cx + ux * distance + uy * shard, cy + uy * distance - ux * shard);
      g.close();
    }
    g.fillColor = new Color(accent.r, accent.g, accent.b, 245 * opacity);
    g.fill();
    const core = (flash ? 9 : 13) * opacity * opacity;
    g.ellipse(cx, cy, core + level * opacity, core * .65);
    g.fillColor = new Color(255, 250, 235, 250 * opacity);
    g.fill();
  }

  private drawMessageBurst(g: Graphics, screenX: number, screenY: number, radius: number, level: number, age: number, cell: number) {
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

  private drawPaperclipArc(g: Graphics, effect: any, projection: EffectProjection) {
    const age = effect.total - effect.left;
    const alpha = Math.max(0, 1 - Math.max(0, age - effect.hold) / (effect.total - effect.hold));
    const x = projection.x(effect.x) - width / 2;
    const y = height / 2 - projection.y(effect.y) + effect.fromLift * projection.cell;
    const toX = projection.x(effect.toX) - width / 2;
    const toY = height / 2 - projection.y(effect.toY) + effect.toLift * projection.cell;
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
    const firstLevel = this.fullBleedBattle;
    const projection = { x: (x: number) => this.centerX(x), y: (y: number) => this.centerY(y),
      cell: this.cell, time: this.visualTime };
    for (const object of battle.obstacles) {
      const sourceArt = 'furniture/' + object.type;
      const art = firstLevel && levelOneFurnitureBounds[sourceArt] ? sourceArt + '-trimmed' : sourceArt;
      const size = this.frames.get(art)!.originalSize;
      const visualWidth = firstLevel ? object.w * this.cell : size.width * furnitureArtScale;
      const tallerDesk = firstLevel && object.type === 'desk-double';
      const visualHeight = tallerDesk ? levelOneDoubleDeskHeight * this.cell : visualWidth * size.height / size.width;
      const x = this.boardLeft + (object.x + object.w / 2) * this.cell;
      const y = this.boardTop + (object.y + object.h) * this.cell;
      entities.push({ art, x, y,
        w: visualWidth, h: visualHeight, stretch: tallerDesk, anchor: 1, object });
      const barY = Math.max(y - visualHeight - 6, this.boardTop + object.y * this.cell + 3);
      this.healthBar(overlay, x, barY, object.hp, object.maxHp, obstacleHealth, .72, obstacleHealthShadow);
    }
    for (const [x, y] of this.battle.level.entrances)
      entities.push({ art: 'props/entrance', x: this.centerX(x) - 4, y: this.centerY(y) + 15, w: 43, h: 75, anchor: 1 });
    const goalX = this.goalScreenX();
    const goalY = this.goalScreenY();
    entities.push({ art: 'props/goal', x: goalX, y: goalY, w: 105, h: 100, anchor: 1 });
    for (const tower of battle.towers) {
      const x = this.centerX(tower.x + (tower.w - 1) / 2);
      const y = this.centerY(tower.y + (tower.h - 1) / 2);
      // Keep the base and body at the same depth while recoil moves the sprite.
      const body = this.towerBody(tower, battle, ground, overlay, projection, firstLevel);
      entities.push({ art: towerBase, x, y, w: body.w, h: firstLevel ? tower.h * this.cell : standardCell }, body);
    }
    const meetingCard = (x: number, y: number, alpha = 255) => {
      this.box(overlay, x - 7, y - 5, 14, 10, new Color(93, 55, 24, alpha));
      this.box(overlay, x - 6, y - 4, 12, 8, new Color(255, 214, 76, alpha));
      this.box(overlay, x - 3, y - 2, 6, 2, new Color(111, 64, 25, alpha));
      this.box(overlay, x - 3, y + 1, 4, 1, new Color(111, 64, 25, alpha));
    };
    let speechCount = 0;
    for (const enemy of battle.enemies) {
      const x = this.centerX(enemy.x), y = this.centerY(enemy.y) + 12;
      const slow = coffeeSlow(battle.coffeeStains, enemy, battle.clock);
      if (slow > 0) this.drawCoffeeSteps(overlay, x, y, enemy.distance, enemy.facing, slow);
      const walk = 'walk-0' + (1 + Math.floor(enemy.distance * 11) % 4);
      let pose = walk;
      if (enemy.blame && enemy.blamePan) {
        pose = battle.clock - enemy.blame.startedAt < .06 ? 'blame-warning'
          : Math.sin(this.visualTime * 9) > 0 ? 'blame-point' : 'blame-point-02';
      }
      pose = this.enemyReactionPose(enemy, pose);
      if ((enemy.stunUntil ?? 0) > battle.clock) {
        this.drawMessageStun(overlay, x, y - 61, enemy.stunUntil - battle.clock, this.visualTime);
      }
      const calling = enemy.meetingUntil != null;
      const direction = calling ? enemy.meetingDirection : null;
      const facing = direction?.dx ? -direction.dx : enemy.facing;
      const sprinting = enemy.chaserPhase === 'sprint' && (enemy.stunUntil ?? 0) <= battle.clock;
      const chaser = enemy.type === 'progress-chaser';
      if (chaser) {
        const left = enemy.chaserUntil - battle.clock;
        if (enemy.chaserPhase === 'sprint') pose = 'sprint-0' + (1 + Math.floor(enemy.distance * 6) % 4);
        if (enemy.chaserPhase === 'rest') {
          const review = left > 1.35 ? 'review' : 'review-turn';
          pose = battle.clock - enemy.chaserRestStartedAt < .16 ? 'brake' : left > .24 ? review : 'ready';
        }
        pose = this.enemyReactionPose(enemy, pose);
        if (sprinting) {
          for (let line = 0; line < 3; line++) {
            const offset = (enemy.distance * 24 + line * 7) % 21;
            this.box(overlay, x - facing * (24 + offset) - 4, y - 8 - line * 8, 8, 1,
              new Color(230, 219, 190, 145 - offset * 4));
          }
        }
      }
      if (enemy.paperSlowUntil.some(until => until > battle.clock)) {
        const drift = this.visualTime * 17 % 7;
        for (const side of [-1, 1]) this.box(overlay, x + side * (11 + drift), y - 8 - drift, 4, 2,
          new Color(245, 238, 207, 185 - drift * 15));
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
      const shifter = enemy.type === 'blame-shifter';
      const sourceArt = enemyArt(enemy.type) + pose;
      const art = firstLevel && this.frames.has(sourceArt + '-trimmed') ? sourceArt + '-trimmed' : sourceArt;
      const enemyWidth = chaser ? this.cell * progressChaserCanvasSize : firstLevel ? this.cell * (shifter ? levelOneShifterWidth : levelOneWorkerWidth) : shifter ? 72 : 67;
      const enemySize = this.frames.get(art)!.originalSize;
      const enemyHeight = chaser ? enemyWidth : firstLevel ? enemyWidth * enemySize.height / enemySize.width : 62;
      const barY = y - (firstLevel ? enemyHeight * .88 + 5 : 55);
      entities.push({ art, x, y, w: enemyWidth, h: enemyHeight, anchor: 352 / 384, facing, object: enemy,
        angle: (enemy.stunUntil ?? 0) > battle.clock ? Math.sin(this.visualTime * 7) * 1.5 : 0 });
      this.healthBar(overlay, x, barY, enemy.hp, enemy.stats.hp, enemyHealth);
      if (enemy.speech.text && enemy.speech.until > battle.clock) {
        const bubble = this.speechPool[speechCount] ??= new EnemySpeechBubble(
          this.speechLayer, this.frames.get('hud/speech-body')!, this.frames.get('hud/speech-tail')!,
          this.chineseFont,
        );
        bubble.show(enemy.speech.text, x - width / 2, height / 2 - (barY - 3),
          this.boardLeft - width / 2, this.boardLeft + this.boardWidth - width / 2, height / 2 - 47);
        speechCount++;
      }
    }
    for (let i = speechCount; i < this.speechPool.length; i++) this.speechPool[i].node.active = false;
    for (const pan of battle.blamePans) {
      const distance = Math.hypot(pan.target.x - pan.fromX, pan.target.y - pan.fromY);
      const remaining = Math.hypot(pan.target.x - pan.x, pan.target.y - pan.y);
      const progress = Math.max(0, Math.min(1, (distance - remaining) / Math.max(.01, distance - .3)));
      const lift = Math.sin(progress * Math.PI) * 22;
      const px = this.centerX(pan.x), py = this.centerY(pan.y) - 23 - lift;
      transients.push({ art: blameShifter + 'pan', x: px, y: py,
        w: 54, h: 46.5, angle: (battle.clock - pan.bornAt) * 420 });

    }
    this.drawWeaponEffects(ground, overlay, battle, projection, transients);
    for (const effect of battle.effects) {
      const x = this.centerX(effect.x), y = this.centerY(effect.y);
      const alpha = effect.left / effect.total;
      if (effect.type === 'down') {
        const art = enemyArt(effect.enemyType) + 'death-03';
        const size = this.frames.get(art)!.originalSize;
        const shifter = effect.enemyType === 'blame-shifter';
        const liveWidth = shifter ? levelOneShifterWidth : levelOneWorkerWidth;
        const liveBounds = shifter ? levelOneShifterBounds : levelOneWorkerBounds;
        const scale = effect.enemyType === 'progress-chaser' ? this.cell * progressChaserCanvasSize / size.width : this.cell * liveWidth / liveBounds.width;
        entities.push({ art, x, y: y + 12, w: firstLevel || effect.enemyType === 'progress-chaser' ? size.width * scale : 67,
          h: firstLevel || effect.enemyType === 'progress-chaser' ? size.height * scale : 62, anchor: 352 / 384,
          facing: effect.facing, alpha: Math.min(1, effect.left / .24) });
      } else if (effect.type === 'meeting-invite') {
        meetingCard(this.centerX(effect.x + (effect.toX - effect.x) * (1 - alpha)),
          this.centerY(effect.y + (effect.toY - effect.y) * (1 - alpha)) - 26, 255 * alpha);
      } else if (effect.type === 'blame-contact') {
        overlay.ellipse(x - width / 2, height / 2 - y + 24, 12 + 12 * (1 - alpha), 18 + 8 * (1 - alpha));
        overlay.strokeColor = new Color(255, 182, 87, 240 * alpha);
        overlay.lineWidth = 3;
        overlay.stroke();
      } else if (effect.type === 'escape') {
        this.label(this.worldLabels, 'escape', '有空吗？ −1', goalX, goalY - 93, 16, red);
        this.range(overlay, goalX, goalY - 32, .45 + .55 * (1 - alpha), new Color(243, 78, 57, 115 * alpha));
      }
    }
    if (this.active() && this.selectedStage !== 0 && this.buildTile) {
      this.placementMarker(overlay, this.buildTile.x, this.buildTile.y, 1, 1);
    }
    if (this.selected && this.active()) {
      const { x, y, w, h } = this.selected;
      this.dashedFootprint(overlay, x, y, w, h, gold, new Color(255, 210, 108, 48));
      this.range(ground, this.centerX(x + (w - 1) / 2), this.centerY(y + (h - 1) / 2),
        this.selected.weapon.levels[this.selected.level].range, green);
    }
    const priority = battle.priorityTarget;
    if (priority && this.active()) {
      if (priority.kind === 'obstacle')
        this.dashedFootprint(overlay, priority.x, priority.y, priority.w, priority.h, gold);
      const point = targetCenter(priority);
      overlay.circle(this.centerX(point.x) - width / 2, height / 2 - this.centerY(point.y), 14);
      overlay.strokeColor = gold;
      overlay.lineWidth = 2;
      overlay.stroke();
    }
    entities.sort((a, b) => (a.depthY ?? a.y) - (b.depthY ?? b.y));
    entities.push(...transients);
    for (const [index, entity] of entities.entries()) {
      const sprite = this.actorPool[index] ??= this.sprite(this.actors, 'Entity ' + index);
      sprite.node.active = true;
      const bounds = this.drawSprite(sprite, entity, entity.stretch);
      if (entity.object) this.objectHits.push({ bounds, object: entity.object });
    }
    for (let i = entities.length; i < this.actorPool.length; i++) this.actorPool[i].node.active = false;
    this.renderHud();
    for (const [id, label] of Object.entries(this.labels)) label.node.active = this.usedLabels.has(id);
  }

  private placementMarker(g: Graphics, x: number, y: number, w: number, h: number) {
    const x0 = this.boardLeft + x * this.cell + 3 - width / 2;
    const y0 = height / 2 - this.boardTop - (y + h) * this.cell + 3;
    g.roundRect(x0, y0, w * this.cell - 6, h * this.cell - 6, 6);
    g.fillColor = new Color(0, 0, 0, 77);
    g.fill();
    this.dashedFootprint(g, x, y, w, h, new Color(255, 246, 224));
  }

  private dashedFootprint(g: Graphics, x: number, y: number, w: number, h: number, color: Color, fill?: Color) {
    const x0 = this.boardLeft + x * this.cell + 3 - width / 2;
    const y0 = height / 2 - this.boardTop - (y + h) * this.cell + 3;
    const x1 = x0 + w * this.cell - 6;
    const y1 = y0 + h * this.cell - 6;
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

  private drawBeam(g: Graphics, beam: ReturnType<typeof beamArea>, age: number, charging: boolean, glow: number, level: number, projection: EffectProjection) {
    const x = projection.x(beam.x) - width / 2, y = height / 2 - projection.y(beam.y);
    const length = beam.length * projection.cell, spread = beam.width * projection.cell;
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
    g.circle(x - width / 2, height / 2 - y, radius * this.cell);
    g.fillColor = color;
    g.fill();
  }

  private waveBanner(wave: number, clock: number) {
    const age = clock - this.battle.waveStartedAt;
    if (age < 0 || age >= 1.85) return;
    const enter = Math.min(1, age / .3);
    const scale = .58 + .42 * (1 - (1 - enter) ** 3);
    const opacity = Math.min(1, (1.85 - age) / .25);
    const centerY = this.boardTop + this.boardHeight / 2;
    const panelWidth = 356 * scale;
    const panelHeight = 53 * scale;
    const g = this.controlsInk;
    g.roundRect(-panelWidth / 2, height / 2 - centerY - panelHeight / 2, panelWidth, panelHeight, 11 * scale);
    g.fillColor = new Color(13, 37, 39, Math.round(233 * opacity));
    g.fill();
    const label = this.label(this.textLayer, 'alert',
      '第 ' + (wave + 1) + ' 波 · ' + this.battle.level.waves[wave].title, width / 2, centerY, 28,
      new Color(255, 246, 216, Math.round(255 * opacity)));
    label.node.setScale(scale, scale, 1);
  }

  private renderHud() {
    for (const sprites of this.actionSprites.values()) {
      sprites.icon.node.active = false;
      sprites.coin.node.active = false;
    }
    const { phase, clock, lives, gold: balance, wave, nextWaveAt } = this.battle;
    const g = this.controlsInk;
    const edge = new Color(70, 113, 106);
    const hudX = this.fullBleedBattle ? this.safeHudLeft + battleHudInset : -this.sideSpace;
    const bodyLeft = this.boardLeft;
    const bodyRight = this.boardLeft + this.boardWidth;
    const bodyBottom = this.boardBottom;
    const frameColor = new Color(26, 55, 60);
    if (!this.fullBleedBattle && this.sideSpace > 0) {
      this.box(g, hudX, battleHudHeight, this.sideSpace, bodyBottom - battleHudHeight, frameColor);
      this.box(g, width, battleHudHeight, this.sideSpace, bodyBottom - battleHudHeight, frameColor);
      this.box(g, hudX, bodyBottom, this.safeContentWidth, 18, frameColor, edge);
    }
    if (!this.fullBleedBattle) {
      this.box(g, bodyLeft - 2, this.boardTop, 2, this.boardHeight, edge);
      this.box(g, bodyRight, this.boardTop, 2, this.boardHeight, edge);
    }
    const hudCenter = this.hudHeight / 2;
    const hudButtonHeight = this.hudHeight - 4;
    const actionX = hudX + hudButtonInset;
    const actionY = hudCenter - hudButtonHeight / 2;
    const showNextWave = phase === 'running' && nextWaveAt !== null;
    const nextX = actionX + hudButtonWidths.pause + hudButtonGap;
    const exitX = phase === 'ready' ? actionX + hudButtonWidths.start + hudButtonGap
      : showNextWave ? nextX + hudButtonWidths.next + hudButtonGap : nextX;
    const panelWidth = this.selectedStage === 0 ? battleHudWidth : exitX - hudX + hudButtonWidths.exit + 6;
    this.hudPlate(g, hudX, 2, panelWidth, this.hudHeight - 4, 5, new Color(8, 34, 42), new Color(61, 106, 109));
    this.hudPlate(g, hudX + 4, 5, 423, this.hudHeight - 10, 4, new Color(10, 39, 47), new Color(35, 75, 80));
    this.box(g, hudX + 8, 3, panelWidth - 16, 1, new Color(114, 151, 150, 95));
    for (const divider of [101, 204, 281]) {
      this.box(g, hudX + divider, hudCenter - 9, 1, 18, new Color(53, 99, 103));
    }
    const coin = this.textLayer.getChildByName('hud/coin');
    if (coin) this.at(coin, hudX + 124, hudCenter);
    this.label(this.textLayer, 'wave', '第 ' + (wave + 1) + '/' + this.battle.level.waves.length + ' 波', hudX + 53, hudCenter, 19);
    this.label(this.textLayer, 'wallet', String(balance), hudX + 166, hudCenter, 25, new Color(255, 199, 79));
    if (this.selectedStage !== 0) {
      this.label(this.textLayer, 'battleStage', this.selectedStage < 0 ? '演示关' : '第 ' + this.selectedStage + ' 关',
        hudX + 242, this.selectedStage > 0 ? hudCenter - 7 : hudCenter, 17);
      if (this.selectedStage > 0) {
        this.label(this.textLayer, 'battleStageName', stageNames[this.selectedStage - 1],
          hudX + 242, hudCenter + 8, 9);
      }
    }
    this.label(this.textLayer, 'defense', '工位防线', hudX + 319, hudCenter, 15);
    const loss = this.battle.effects.find(effect => effect.type === 'escape');
    for (let i = 0; i < rules.lives; i++) {
      const filled = i < lives;
      const color = filled ? new Color(77, 210, 176) : new Color(35, 65, 71);
      const x = hudX + 356 + i * 13;
      this.box(g, x, hudCenter - 6.5, 11, 13, i === lives && loss ? new Color(239, 108, 87) : color);
      if (filled) this.box(g, x + 1, hudCenter - 5.5, 9, 1, new Color(157, 245, 216));
      this.box(g, x, hudCenter + 5.5, 11, 1, new Color(12, 60, 65, 140));
    }

    if (this.selectedStage !== 0 && (phase === 'ready' || phase === 'running')) {
      this.button('退出', exitX, actionY, hudButtonWidths.exit, hudButtonHeight, () => {
        this.pausedBeforeExit = this.paused;
        this.paused = true;
        this.buildTile = null;
        this.exitPrompt = true;
      }, true, 'primary');
    }
    if (phase === 'ready') this.button('开始防守', actionX, actionY, hudButtonWidths.start, hudButtonHeight, () => {
      startWave(this.battle);
    }, true, 'neutral');
    if (phase === 'running') {
      this.button(this.paused ? '继续' : '暂停', actionX, actionY, hudButtonWidths.pause, hudButtonHeight,
        () => { this.paused = !this.paused; this.buildTile = null; }, true, 'neutral');
      if (nextWaveAt === null) {
        this.waveBanner(wave, clock);
      } else {
        const seconds = Math.max(1, Math.min(rules.waveBreak, Math.ceil(nextWaveAt - clock)));
        this.button('下一波 ' + seconds + ' 秒', nextX, actionY, hudButtonWidths.next, hudButtonHeight,
          () => { startWave(this.battle); }, !this.paused, 'neutral');
      }
    }
    if (this.selected?.type === 'tower' && this.active()) {
      const selected = this.selected;
      const next = selected.type === 'tower' && selected.weapon.levels[selected.level + 1];
      const layout = weaponActionLayout({
        x: this.boardLeft + selected.x * this.cell, y: this.boardTop + selected.y * this.cell,
        w: selected.w * this.cell, h: selected.h * this.cell,
      }, { left: this.boardLeft + 4, right: this.boardLeft + this.boardWidth - 4,
        top: this.fullBleedBattle ? this.boardTop + 4 : 48, bottom: this.boardBottom - 4 });
      this.objectAction('remove', removalRefund(selected), layout.remove.x, layout.remove.y, canRemove(this.battle, selected),
        () => { if (clear(this.battle, selected)) this.selected = null; });
      if (next) this.objectAction('upgrade', next.cost, layout.upgrade.x, layout.upgrade.y, balance >= next.cost,
        () => { upgrade(this.battle, selected); });
    }
    this.renderBuildWheel();
    if (this.exitPrompt) this.drawExitPrompt();
    this.introArt.node.active = !!this.enemyIntro;
    if (this.enemyIntro) this.drawEnemyIntro(this.enemyIntro);
    if (phase === 'won' || phase === 'lost') this.drawResult(phase === 'won');
  }

  private renderBuildWheel() {
    this.buildControls.length = 0;
    const tile = this.buildTile;
    const open = !!tile && !!this.loadout.length && this.active() && !this.exitPrompt;
    this.buildShade.node.active = this.buildWheel.active = open;
    if (!tile || !open) return;
    const tx = this.centerX(tile.x), ty = this.centerY(tile.y);
    const slots = buildWheelSlots({ x: tx, y: ty }, { x: this.boardLeft, y: this.boardTop, w: this.boardWidth, h: this.boardHeight });
    const age = this.visualTime - this.buildOpenedAt;
    this.drawSprite(this.buildShade, { art: 'hud/build-wheel-shade', x: tx, y: ty,
      w: 370, h: 370, alpha: Math.min(1, age / .11) });
    const g = this.controlsInk;
    this.placementMarker(g, tile.x, tile.y, 1, 1);
    for (const [i, weapon] of this.loadout.entries()) {
      const life = Math.max(0, Math.min(1, (age - i * .065) / .23));
      const icon = this.buildIcons[i];
      icon.node.active = life > 0;
      if (!life) continue;
      const progress = 1 - (1 - life) ** 3;
      const overshoot = Math.sin(Math.PI * Math.max(0, (life - .55) / .45)) * .036;
      const travel = progress + overshoot;
      const slot = slots[i];
      const x = tx + (slot.x - tx) * travel;
      const y = ty + (slot.y - ty) * travel;
      const available = canPlace(this.battle, tile.x, tile.y, weapon);
      const size = .18 + .82 * travel;
      const radius = wheelItemRadius * size;
      g.circle(x - width / 2, height / 2 - y - 2 * size, radius);
      g.fillColor = new Color(7, 20, 20, 164);
      g.fill();
      g.circle(x - width / 2, height / 2 - y, radius);
      g.fillColor = available ? new Color(255, 229, 175) : new Color(64, 72, 68);
      g.fill();
      this.drawSprite(icon, { art: towerArt(weapon.levels[0].art, 'idle-open'), x, y: y - 8 * size,
        w: 47 * size, h: 43 * size, alpha: available ? 1 : .36 });
      this.label(this.buildWheel, 'buildPrice' + i, String(weapon.levels[0].cost), x, y + 16 * size, 16 * size,
        available ? new Color(53, 39, 25) : new Color(186, 193, 183));
      this.buildControls.push({
        x: x - radius, y: y - radius, w: 2 * radius, h: 2 * radius,
        action: available && life === 1 ? () => {
          if (!this.active() || !place(this.battle, tile.x, tile.y, weapon)) return;
          this.buildTile = null;
        } : undefined,
      });
    }
    for (let i = this.loadout.length; i < this.buildIcons.length; i++) this.buildIcons[i].node.active = false;
  }

  private drawEnemyIntro(kind: EnemyKind) {
    const g = this.controlsInk;
    this.controls.length = 0;
    this.box(g, 0, 0, width, height, new Color(6, 22, 25, 190));
    this.box(g, 190, 154, 740, 322, new Color(18, 48, 53), gold);
    this.box(g, 217, 190, 217, 236, new Color(29, 64, 65));
    this.drawWalkPreview(this.introArt, kind, 255, 399, 305, Date.now() / 1000);
    for (const [i, line] of enemyGuide[kind].entries()) {
      this.label(this.textLayer, 'introLine' + i, line, 671, 201 + i * 48, i ? 19 : 30);
    }
    this.button('继续游戏', 586, 405, 170, 42, () => {
      this.seen.add(kind);
      try { sys.localStorage.setItem(seenKey, Array.from(this.seen).join(',')); } catch (error) { console.warn(error); }
      this.enemyIntro = null;
    });
  }

  private drawExitPrompt() {
    const g = this.controlsInk;
    this.controls.length = 0;
    this.box(g, 0, 44, width, height - 44, new Color(7, 21, 24, 170));
    this.box(g, 355, 218, 410, 184, new Color(18, 48, 53), gold);
    this.label(this.textLayer, 'exitTitle', '退出本局？', 560, 257, 28);
    this.label(this.textLayer, 'exitHint', '本局进度将丢失', 560, 304, 20);
    this.button('取消', 402, 340, 136, 42, () => {
      this.exitPrompt = false;
      this.paused = this.pausedBeforeExit;
    });
    this.button('确认退出', 582, 340, 136, 42, () => this.buildStageSelect());
  }

  private goalScreenX() { return this.centerX(this.battle.level.goal[0]) - 32; }
  private goalScreenY() { return this.centerY(this.battle.level.goal[1]) + 26; }

  private drawResult(won: boolean) {
    const age = won ? this.visualTime - this.clockOutStartedAt : 1;
    const g = this.controlsInk;
    const enter = Math.min(1, age / .42);
    if (enter <= 0) return;
    const ease = 1 - (1 - enter) ** 3;
    this.box(g, this.boardLeft, this.boardTop, this.boardWidth, this.boardHeight, new Color(6, 25, 30, 214 * ease));
    const panelY = 224 + 22 * (1 - ease);
    this.box(g, 350, panelY, 420, 181, new Color(18, 48, 53, 246 * ease),
      new Color(249, 209, 119, 210 * ease));
    const text = new Color(255, 246, 216, 255 * ease);
    this.label(this.textLayer, 'result', won ? '滴！准时下班' : '滴！下班失败', 560, panelY + 37, 33, text);
    this.label(this.textLayer, 'summary', '击倒 ' + this.battle.kills + ' · 漏过 ' + this.battle.escaped,
      560, panelY + 82, 21, text);
    const reward = stages[this.selectedStage - 1]?.reward as keyof typeof weapons | undefined;
    if (won && reward && this.firstClear) this.label(this.textLayer, 'reward', '解锁 ' + weapons[reward].name, 560, panelY + 163, 18, gold);
    if (enter < 1) return;
    if (this.selectedStage !== 0) {
      this.button('再玩一局', 414, panelY + 112, 126, 39, () => this.buildLoadout(this.selectedStage));
      this.button('返回选关', 580, panelY + 112, 126, 39, () => this.buildStageSelect());
    } else {
      this.button('再玩一局', 497, panelY + 112, 126, 39, () => this.resetBattle());
    }
  }

  private active() {
    return !this.paused && !this.enemyIntro && (this.battle.phase === 'ready' || this.battle.phase === 'running');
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
    const x = Math.floor((p.x - this.boardLeft) / this.cell), y = Math.floor((p.y - this.boardTop) / this.cell);
    return x >= 0 && x < (this.grid?.cols ?? cols) && y >= 0 && y < (this.grid?.rows ?? rows) ? { x, y } : null;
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
    if (this.menu) {
      this.pointerStart = point;
      this.pointerMoved = false;
      const { x, y, w, h } = this.loadoutBelt;
      this.loadoutSwipeOffset = this.loadoutUI && this.contains(point, x, y, w, h) ? this.loadoutOffset : null;
      this.pressedMenuControl = this.menuControls.find(c => this.contains(point, c.x, c.y, c.w, c.h));
      return;
    }
    this.pointerStart = point;
    this.pointerMoved = false;

  }

  private move(event: EventTouch) {
    this.movePointer(event.getID(), this.point(event));
  }

  private movePointer(id: number | null, point: Point) {
    const start = this.pointerStart;
    if (id === null || id !== this.touchId || !start) return;
    if (Math.hypot(point.x - start.x, point.y - start.y) >= 8) this.pointerMoved = true;
    if (this.pointerMoved && this.loadoutSwipeOffset !== null) {
      this.loadoutOffset = this.loadoutSwipeOffset + start.x - point.x;
      this.layoutLoadout(false);
      return;
    }

  }

  private end(event: EventTouch) {
    this.release(event.getID(), this.point(event));
  }

  private release(id: number | null, point: Point) {
    if (id === null || id !== this.touchId) return;
    if (this.menu) {
      const control = this.pressedMenuControl;
      const start = this.pointerStart;
      const moved = this.pointerMoved;
      this.pressedMenuControl = undefined;
      this.touchId = null;
      this.pointerStart = null;
      this.loadoutSwipeOffset = null;
      if (!start || moved || Math.hypot(point.x - start.x, point.y - start.y) >= 8) return;
      if (control && this.contains(point, control.x, control.y, control.w, control.h)) control.action?.();
      else this.toggleLoadoutAt(point);
      return;
    }
    const start = this.pointerStart;
    const moved = this.pointerMoved;
    this.touchId = null;
    this.pointerStart = null;
    if (!start || moved || Math.hypot(point.x - start.x, point.y - start.y) >= 8) return;
    const choice = this.buildControls.find(c => Math.hypot(point.x - c.x - c.w / 2, point.y - c.y - c.h / 2) <= c.w / 2);
    if (choice) {
      choice.action?.();
      return;
    }
    const tile = this.tile(point);
    const control = this.controls.find(c => this.contains(point, c.x, c.y, c.w, c.h));
    if (control) {
      control.action?.();
      return;
    }
    if (!this.active() || (this.fullBleedBattle && !tile)) return;
    this.buildTile = null;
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
    if (tile && item === 'free' && this.loadout.length) {
      this.buildTile = tile;
      this.buildOpenedAt = this.visualTime;
    }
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
    this.pressedMenuControl = undefined;
    this.loadoutSwipeOffset = null;
    this.pointerStart = null;
  }

  private hide() {
    this.touchId = null;
    this.pressedMenuControl = undefined;
    this.loadoutSwipeOffset = null;
    this.pointerStart = null;
    if (this.battle.phase === 'running') this.paused = true;
  }
}
