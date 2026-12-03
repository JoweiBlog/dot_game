import {
  paths,
  lengths,
  cols,
  rows,
  goal,
  createLevelTiles,
} from '../config/office-demo.js';
import { footprint } from '../config/level-shared.js';
import { createDialogue, updateDialogue } from './enemy-dialogue.js';

const staplerArt = 'weapons/stapler';
export const levels = [
  {
    cost: 40, damage: 12, range: 2.6, art: staplerArt,
    projectile: { speed: 16, size: 19, muzzle: 0.38 },
  },
  {
    cost: 45, damage: 18, range: 2.9, art: staplerArt + '/v2',
    projectile: { speed: 15, size: 23, muzzle: 0.43 },
    impact: { impactSize: 36, impactDuration: 0.24 },
  },
  {
    cost: 75, damage: 27, range: 3.3, art: staplerArt + '/v3',
    projectile: { speed: 24, size: 19, muzzle: 0.42 },
    impact: { impactSize: 31, impactDuration: 0.14 },
  },
];
export const weapons = {
  stapler: {
    name: '订书机',
    sprite: 'stapler',
    w: 1,
    h: 1,
    levels,
    cooldown: 0.55,
    hitFeedback: {
      reactionFrames: ['hit-01'],
      reactionDuration: 0.18,
      impactArt: 'hud/impact',
      impactDuration: 0.22,
      impactSize: 28,
    },
  },
  projector: {
    name: '投影仪',
    w: 1,
    h: 1,
    beam: { width: 0.8, windup: 0.24, flash: 0.24 },
    levels: [
      { cost: 60, damage: 10, range: 3.3, cycle: 1.35, art: 'weapons/projector/v1', muzzle: 0.38, glow: 145 },
      { cost: 55, damage: 13, range: 3.7, cycle: 1.25, art: 'weapons/projector/v2', muzzle: 0.4, glow: 180 },
      { cost: 85, damage: 16, range: 4.1, cycle: 1.15, art: 'weapons/projector/v3', muzzle: 0.41, glow: 220 },
    ],
    hitFeedback: {
      reactionFrames: ['hit-light'],
      reactionDuration: 0.20,
      impactArt: null,
      impactDuration: 0.18,
      impactSize: 26,
    },
  },
  messageStorm: {
    name: '消息风暴', w: 1, h: 1,
    message: true,
    levels: [
      { cost: 75, damage: 3, range: 2.8, directions: 4, cycle: 2.8, stun: 1.0, speed: 7, splashRadius: 0, splashDamage: 0, splashStun: 0, art: 'weapons/message-storm/v1' },
      { cost: 65, damage: 4, range: 3.1, directions: 8, cycle: 2.6, stun: 1.4, speed: 7, splashRadius: 0, splashDamage: 0, splashStun: 0, art: 'weapons/message-storm/v2' },
      { cost: 90, damage: 5, range: 3.4, directions: 8, cycle: 2.4, stun: 1.8, speed: 7, splashRadius: .85, splashDamage: 2, splashStun: .7, art: 'weapons/message-storm/v3' },
    ],
    hitFeedback: {
      reactionFrames: ['hit-light'], reactionDuration: 0,
      impactArt: null, impactDuration: 0, impactSize: 0,
    },
  },
  paperclip: {
    name: '回形针弹射器',
    w: 1, h: 1,
    chain: { interval: .06, decay: .75 },
    levels: [
      { cost: 80, damage: 16, range: 2.8, bounceRange: 1.35, hits: 3, cycle: 1.1, muzzle: .44, muzzleY: .05, art: 'weapons/paperclip/v1' },
      { cost: 70, damage: 21, range: 3.1, bounceRange: 1.6, hits: 4, cycle: 1.0, muzzle: .44, muzzleY: .06, art: 'weapons/paperclip/v2' },
      { cost: 100, damage: 27, range: 3.4, bounceRange: 1.85, hits: 5, cycle: .9, muzzle: .44, muzzleY: .06, art: 'weapons/paperclip/v3' },
    ],
    hitFeedback: {
      reactionFrames: ['hit-light'], reactionDuration: .20,
      impactArt: null, impactDuration: .16, impactSize: 25,
    },
  },
  stampCannon: {
    name: '公章炮',
    w: 1,
    h: 1,
    stamp: { flight: .34, aftermath: 1.25 },
    levels: [
      { cost: 90, damage: 18, range: 3.1, radius: 1.10, cycle: 1.9, art: 'weapons/stamp-cannon/v1' },
      { cost: 75, damage: 23, range: 3.4, radius: 1.40, cycle: 1.8, art: 'weapons/stamp-cannon/v2' },
      { cost: 105, damage: 29, range: 3.7, radius: 1.70, cycle: 1.7, art: 'weapons/stamp-cannon/v3' },
    ],
    hitFeedback: {
      reactionFrames: ['hit-light'], reactionDuration: .20,
      impactArt: null, impactDuration: .18, impactSize: 24,
    },
  },
  shredder: {
    name: '碎纸机',
    w: 1,
    h: 1,
    paper: { angle: 80, windup: .24, slowDuration: .8 },
    levels: [
      { cost: 75, damage: 15, range: 2.4, radius: 2.6, slow: .12, cycle: 1.75, art: 'weapons/shredder/v1' },
      { cost: 65, damage: 19, range: 2.6, radius: 2.8, slow: .19, cycle: 1.65, art: 'weapons/shredder/v2' },
      { cost: 95, damage: 23, range: 2.8, radius: 3.0, slow: .26, cycle: 1.55, art: 'weapons/shredder/v3' },
    ],
    hitFeedback: {
      reactionFrames: ['hit-light'], reactionDuration: .20,
      impactArt: null, impactDuration: .18, impactSize: 22,
    },
  },
  coffeeMachine: {
    name: '浓缩喷射机',
    w: 1,
    h: 1,
    coffee: { angle: 145, windup: 0.3, cycle: 1, duration: 2, interval: 0.5 },
    levels: [
      { cost: 50, damage: 1, range: 2.8, radius: 2.8, slow: 0.30, art: 'weapons/coffee-machine/v1' },
      { cost: 55, damage: 1, range: 3.3, radius: 3.3, slow: 0.45, art: 'weapons/coffee-machine/v2' },
      { cost: 80, damage: 1, range: 3.8, radius: 3.8, slow: 0.60, art: 'weapons/coffee-machine/v3' },
    ],
    hitFeedback: {
      reactionFrames: ['hit-01'],
      reactionDuration: 0.18,
      impactArt: null,
      impactDuration: 0.18,
      impactSize: 26,
    },
  },
};
export const enemyTypes = {
  'progress-chaser': { hpMultiplier: .85, speedBonus: .10 },
  'blame-shifter': {
    hpMultiplier: 1.5,
    reward: 22,
  },
};
// Temporary gameplay values; not balance targets.
export const blameRules = Object.freeze({ radius: 3, speed: 1.5, maxLifetime: 5, cooldown: 2 });
export function enemyStats(type, wave) {
  const special = enemyTypes[type];
  return special ? { ...wave, ...special, hp: Math.ceil(wave.hp * special.hpMultiplier),
    speed: Math.round((wave.speed + (special.speedBonus ?? 0)) * 100) / 100 } : wave;
}
export const waves = [
  {
    title: '第一批同事',
    count: 16,
    interval: 3,
    hp: 95,
    speed: 0.7,
    reward: 16,
    roster: { 1: 'meeting-caller', 2: 'blame-shifter', 5: 'blame-shifter', 6: 'progress-chaser', 10: 'blame-shifter', 11: 'meeting-caller', 13: 'blame-shifter', 14: 'progress-chaser' },
  },
  {
    title: '第二批同事',
    count: 24,
    interval: 2.5,
    hp: 115,
    speed: 0.75,
    reward: 18,
    roster: { 2: 'blame-shifter', 5: 'blame-shifter', 8: 'blame-shifter', 11: 'blame-shifter', 16: 'blame-shifter', 19: 'blame-shifter' },
  },
  {
    title: '最后一批同事',
    count: 32,
    interval: 1.8,
    hp: 145,
    speed: 0.8,
    reward: 22,
    roster: { 2: 'blame-shifter', 5: 'blame-shifter', 8: 'blame-shifter', 11: 'blame-shifter', 18: 'blame-shifter', 21: 'blame-shifter', 24: 'blame-shifter', 27: 'blame-shifter' },
  },
];
export const rules = {
  gold: 1000,
  lives: 5,
  waveBreak: 8,
  waveWarning: 2,
  spawnGap: .12,
  maxEnemySpeed: 2.4,
  entranceClearance: 1.25,
  hitReactionProtection: 1,
  enemies: waves.reduce((sum, w) => sum + w.count, 0),
};

/** @typedef {{title: string, count: number, interval: number, hp: number, speed: number, reward: number, roster?: Record<number, string>, batchStarts?: Record<number, number>, spawnGap?: number, spawnGapByType?: Record<string, number>}} Wave */
/** @typedef {{grid?: {cols: number, rows: number, cell: number}, paths: number[][][], lengths: number[][], routeTotals: number[], entrances: number[][], goal: number[], waves: Wave[], gold: number, createTiles: typeof createLevelTiles}} OfficeLevel */
/** @param {OfficeLevel} level */
export function newBattle(level = demoOffice) {
  const tiles = level.createTiles();
  return {
    level, tiles,
    obstacles: Array.from(new Set(tiles.values())).filter(tile => tile?.kind === 'obstacle'),
    gold: level.gold,
    lives: rules.lives,
    enemies: [],
    towers: [],
    effects: [],
    projectiles: [],
    blamePans: [],
    stampShells: [],
    paperclipChains: [],
    coffeeStains: [],
    coffeeHitTimes: new WeakMap(),
    priorityTarget: null,
    phase: 'ready',
    clock: 0,
    wave: 0,
    waveStartedAt: 0,
    waveSpawned: 0,
    wavePending: 0,
    nextSpawnAt: Infinity,
    nextBatchAt: Infinity,
    nextWaveAt: null,
    spawned: 0,
    kills: 0,
    escaped: 0,
  };
}
const active = (b) => b.phase === 'ready' || b.phase === 'running';
/** @param {(typeof weapons)[keyof typeof weapons]} [weapon] */
export function canPlace(b, x, y, weapon = weapons.stapler) {
  return (
    active(b) &&
    b.gold >= weapon.levels[0].cost &&
    footprint(x, y, weapon.w, weapon.h).every(
      (id) => b.tiles.get(id) === 'free',
    )
  );
}
/** @param {(typeof weapons)[keyof typeof weapons]} [weapon] */
export function place(b, x, y, weapon = weapons.stapler) {
  if (!canPlace(b, x, y, weapon)) return false;
  const { w, h } = weapon;
  const tower = {
    type: 'tower',
    x,
    y,
    w,
    h,
    weapon,
    aimX: 1,
    aimY: 0,
    level: 0,
    cooldown: 0,
    fire: 0,
    flash: 0,
    target: null,
    cells: footprint(x, y, w, h),
  };
  for (const id of tower.cells) b.tiles.set(id, tower);
  b.towers.push(tower);
  b.gold -= weapon.levels[0].cost;
  return true;
}
export function upgrade(b, tower) {
  const next = tower.weapon.levels[tower.level + 1];
  if (
    !active(b) ||
    !next ||
    b.gold < next.cost ||
    !b.towers.includes(tower)
  )
    return false;
  b.gold -= next.cost;
  tower.level++;
  return true;
}
export function removalRefund(tower) {
  const invested = tower.weapon.levels
    .slice(0, tower.level + 1)
    .reduce((gold, level) => gold + level.cost, 0);
  return Math.floor(invested / 2);
}

export function canRemove(b, object) {
  return (
    active(b) &&
    object?.type === 'tower' &&
    b.towers.includes(object) &&
    object.cells.every((id) => b.tiles.get(id) === object)
  );
}

export function clear(b, object) {
  if (!canRemove(b, object)) return false;
  for (const id of object.cells) b.tiles.set(id, 'free');
  b.towers = b.towers.filter(tower => tower !== object);
  b.gold += removalRefund(object);
  return true;
}
export function clockOut(b) {
  if (b.phase === 'clockout') b.phase = 'won';
}
export function startWave(b) {
  if (b.phase === 'ready') {
    b.phase = 'running';
  } else if (b.phase === 'running' && b.nextWaveAt !== null && b.wave + 1 < b.level.waves.length) {
    b.wave++;
  } else {
    return false;
  }
  b.waveStartedAt = b.clock;
  b.waveSpawned = 0;
  b.wavePending = 0;
  b.nextSpawnAt = b.clock + rules.waveWarning;
  b.nextBatchAt = b.nextSpawnAt;
  b.nextWaveAt = null;
  return true;
}

export const demoOffice = {
  paths, lengths, goal, waves, gold: rules.gold, createTiles: createLevelTiles,
  entrances: paths.map(path => path[0]),
  routeTotals: lengths.map(segments => segments.reduce((sum, length) => sum + length, 0)),
};
const chaserRules = { entry: 1, cycle: 3.6, extraDistance: 1, speed: 3 };

export function progressChaserTiming(speed) {
  const normalSpeed = Math.max(0, speed - enemyTypes['progress-chaser'].speedBonus);
  const sprintSpeed = Math.min(speed * chaserRules.speed, rules.maxEnemySpeed);
  const sprint = sprintSpeed > 0
    ? Math.min(chaserRules.cycle, (normalSpeed * chaserRules.cycle + chaserRules.extraDistance) / sprintSpeed)
    : chaserRules.cycle;
  return { sprint, rest: chaserRules.cycle - sprint };
}
const questions = ['审批到哪一步了？', '工资今天能发吗？', '我那笔报销什么时候到账？'];
const meetingRules = { windup: .45, cooldown: 8, duration: 1.5, speed: 3, limit: 3 };

function routePoint(route, distance, level = demoOffice) {
  const path = level.paths[route], segments = level.lengths[route];
  let remaining = distance;
  for (let i = 0; i < segments.length; i++) {
    const length = segments[i];
    if (remaining < length || i === segments.length - 1) {
      const [x, y] = path[i], [a, b] = path[i + 1];
      const dx = (a - x) / length, dy = (b - y) / length;
      const along = Math.min(remaining, length);
      return { x: x + dx * along, y: y + dy * along, dx, dy };
    }
    remaining -= length;
  }
}

function advance(enemy, dt, slow, clock, boostUntil = enemy.meetingBoostUntil, boostMultiplier = meetingRules.speed) {
  const speed = enemy.stats.speed;
  const boostedTime = Math.min(dt, Math.max(0, (boostUntil ?? 0) - clock));
  const normalSpeed = Math.min(speed, rules.maxEnemySpeed) * (1 - slow);
  const boostedSpeed = Math.min(speed * boostMultiplier, rules.maxEnemySpeed) * (1 - slow);
  const boostedDistance = boostedTime * boostedSpeed;
  const remaining = (enemy.level ?? demoOffice).routeTotals[enemy.route] - enemy.distance;
  const travel = boostedDistance + (dt - boostedTime) * normalSpeed;
  enemy.escapeAt = remaining > 0 && travel >= remaining
    ? remaining <= boostedDistance
      ? clock + remaining / boostedSpeed
      : clock + boostedTime + (remaining - boostedDistance) / normalSpeed
    : null;
  enemy.boostTransition = boostedTime > 0 && boostedTime < dt && remaining > boostedDistance &&
    boostedSpeed !== normalSpeed
    ? { time: clock + boostedTime, ...routePoint(enemy.route, enemy.distance + boostedDistance, enemy.level) }
    : null;
  enemy.distance += travel;
  const { x, y, dx } = routePoint(enemy.route, enemy.distance, enemy.level);
  enemy.x = x;
  enemy.y = y;
  if (dx) enemy.facing = dx;
  enemy.remaining = Math.max(0, (enemy.level ?? demoOffice).routeTotals[enemy.route] - enemy.distance);
}

function meetingCandidates(b, caller) {
  return b.enemies.filter(enemy => isAlive(enemy) && enemy.distance > 0 &&
    enemy.remaining > caller.remaining);
}

function updateMeeting(b, caller, now) {
  if (caller.type !== 'meeting-caller' || !isAlive(caller)) return;
  if ((caller.stunUntil ?? 0) > now) {
    if (caller.meetingUntil != null) caller.speech.until = now;
    caller.meetingUntil = null;
    return;
  }
  if (now + 1e-8 < (caller.meetingUntil ?? caller.nextMeetingAt ?? 0)) return;
  const candidates = meetingCandidates(b, caller);
  if (!candidates.length) {
    if (caller.meetingUntil != null) caller.speech.until = now;
    caller.meetingUntil = null;
    return;
  }
  if (caller.meetingUntil == null) {
    caller.meetingUntil = now + meetingRules.windup;
    const { dx, dy } = routePoint(caller.route, caller.distance, caller.level);
    caller.meetingDirection = { dx, dy };
    skillSpeech(caller, '后面的都来，耽误五分钟！', now);
    return;
  }

  caller.meetingUntil = null;
  caller.nextMeetingAt = now + meetingRules.cooldown;
  const random = b.meetingRandom ?? Math.random;
  for (let count = 0; count < meetingRules.limit && candidates.length; count++) {
    const [enemy] = candidates.splice(Math.floor(random() * candidates.length), 1);
    enemy.meetingBoostUntil = now + meetingRules.duration;
    b.effects.push({ type: 'meeting-invite', x: caller.x, y: caller.y,
      toX: enemy.x, toY: enemy.y, left: .24, total: .24 });
  }
}

function startChaserSprint(b, enemy, now) {
  if (!enemy.questionBag?.length) enemy.questionBag = [...questions];
  const choices = enemy.questionBag;
  const allowed = choices.filter(question => question !== enemy.lastQuestion);
  const available = allowed.length ? allowed : choices;
  const random = b.questionRandom ?? Math.random;
  const question = available[Math.floor(random() * available.length)];
  choices.splice(choices.indexOf(question), 1);
  enemy.lastQuestion = question;
  enemy.chaserPhase = 'sprint';
  enemy.chaserUntil = now + progressChaserTiming(enemy.stats.speed).sprint;
  skillSpeech(enemy, question, now);
}

function advanceChaser(b, enemy, dt, slow, start) {
  const end = start + dt;
  const stun = enemy.stunUntil ?? 0;
  enemy.chaserPhase ??= 'entry';
  enemy.escapeAt = null;
  const mark = time => ({ time, ...routePoint(enemy.route, enemy.distance, enemy.level) });
  const motion = [mark(start)];
  let now = start;
  while (enemy.distance < (enemy.level ?? demoOffice).routeTotals[enemy.route]) {
    if (enemy.chaserPhase === 'sprint' && now + 1e-8 >= enemy.chaserUntil) {
      enemy.chaserPhase = 'rest';
      enemy.chaserRestStartedAt = now;
      enemy.chaserUntil = now + progressChaserTiming(enemy.stats.speed).rest;
    }
    const resting = enemy.chaserPhase === 'rest';
    const entering = enemy.chaserPhase === 'entry';
    if (now >= stun && (resting && now + 1e-8 >= enemy.chaserUntil ||
        entering && enemy.distance + 1e-8 >= chaserRules.entry)) {
      startChaserSprint(b, enemy, now);
    }
    if (now >= end - 1e-8) break;

    let next = end;
    if (stun > now) next = Math.min(next, stun);
    if (enemy.chaserPhase !== 'entry' && enemy.chaserUntil > now) next = Math.min(next, enemy.chaserUntil);
    const moving = enemy.chaserPhase !== 'rest' && stun <= now;
    const sprinting = enemy.chaserPhase === 'sprint';
    const boost = sprinting ? Math.max(enemy.chaserUntil, enemy.meetingBoostUntil ?? 0) : enemy.meetingBoostUntil;
    if (moving && enemy.chaserPhase === 'entry') {
      const speed = Math.min(enemy.stats.speed * (boost > now ? meetingRules.speed : 1), rules.maxEnemySpeed) * (1 - slow);
      if (boost > now) next = Math.min(next, boost);
      if (speed > 0) next = Math.min(next, now + (chaserRules.entry - enemy.distance) / speed);
    }
    const multiplier = sprinting ? Math.max(chaserRules.speed, meetingRules.speed) : meetingRules.speed;
    advance(enemy, moving ? next - now : 0, slow, now, boost, multiplier);
    if (enemy.boostTransition) motion.push(enemy.boostTransition);
    motion.push(mark(enemy.escapeAt ?? next));
    now = next;
  }
  enemy.chaserMotion = motion;
  if (motion.length === 1) {
    const { x, y } = motion[0];
    enemy.x = x;
    enemy.y = y;
    enemy.remaining = Math.max(0, (enemy.level ?? demoOffice).routeTotals[enemy.route] - enemy.distance);
  }
}

function isAlive(target) {
  return target?.hp > 0 && (target.kind === 'obstacle' || target.remaining > 0);
}

export function targetCenter(target) {
  return target.kind === 'obstacle'
    ? { x: target.x + (target.w - 1) / 2, y: target.y + (target.h - 1) / 2 }
    : { x: target.x, y: target.y };
}

function closestObstaclePoint(obstacle, x, y) {
  const left = obstacle.x - .5, top = obstacle.y - .5;
  return {
    x: Math.max(left, Math.min(x, left + obstacle.w)),
    y: Math.max(top, Math.min(y, top + obstacle.h)),
  };
}

function aimPoint(target, x, y) {
  return target.kind === 'obstacle' ? closestObstaclePoint(target, x, y) : targetCenter(target);
}

function inRange(target, x, y, range) {
  if (!isAlive(target)) return false;
  const point = aimPoint(target, x, y);
  return Math.hypot(x - point.x, y - point.y) <= range + 1e-8;
}

export function selectPriorityTarget(b, target) {
  if (!active(b)) return false;
  if (!target || target === b.priorityTarget) {
    b.priorityTarget = null;
    return true;
  }
  const targets = target.kind === 'obstacle' ? b.obstacles : b.enemies;
  if (!targets.includes(target) || !isAlive(target)) return false;
  b.priorityTarget = target;
  return true;
}

function findTarget(b, x, y, range) {
  if (inRange(b.priorityTarget, x, y, range)) return b.priorityTarget;
  let target = null;
  for (const enemy of b.enemies) {
    if (inRange(enemy, x, y, range) && (!target || enemy.remaining < target.remaining))
      target = enemy;
  }
  return target;
}

function distanceToMapEdge(x, y, dx, dy, grid = { cols, rows }) {
  // Integer coordinates are cell centers.
  const untilXEdge = dx === 0 ? Infinity : ((dx > 0 ? grid.cols - 0.5 : -0.5) - x) / dx;
  const untilYEdge = dy === 0 ? Infinity : ((dy > 0 ? grid.rows - 0.5 : -0.5) - y) / dy;
  return Math.min(untilXEdge, untilYEdge);
}

function boxImpact(shot, dx, dy, obstacle) {
  const left = obstacle.x - 0.5, top = obstacle.y - 0.5;
  let enter = 0, exit = 1;
  for (const [position, delta, lower, upper] of [
    [shot.x, dx, left, left + obstacle.w],
    [shot.y, dy, top, top + obstacle.h],
  ]) {
    if (delta === 0) {
      if (position < lower || position > upper) return Infinity;
      continue;
    }
    const a = (lower - position) / delta, b = (upper - position) / delta;
    enter = Math.max(enter, Math.min(a, b));
    exit = Math.min(exit, Math.max(a, b));
    if (enter > exit) return Infinity;
  }
  return enter;
}

function enemyImpact(shot, dx, dy, enemy) {
  // Sweep relative to enemy movement so units can enter or leave the path between ticks.
  const x = shot.x - enemy.previousX, y = shot.y - enemy.previousY;
  const relativeX = dx - (enemy.x - enemy.previousX);
  const relativeY = dy - (enemy.y - enemy.previousY);
  const radius = 0.3;
  const c = x * x + y * y - radius * radius;
  if (c <= 0) return 0;
  const a = relativeX * relativeX + relativeY * relativeY;
  const b = x * relativeX + y * relativeY;
  const discriminant = b * b - a * c;
  if (a === 0 || b >= 0 || discriminant < 0) return Infinity;
  return (-b - Math.sqrt(discriminant)) / a;
}

function projectileImpact(shot, dx, dy, enemy, dt) {
  const motion = enemy.chaserMotion;
  if (!motion || motion.length < 3) return enemyImpact(shot, dx, dy, enemy);
  for (let index = 1; index < motion.length; index++) {
    const from = motion[index - 1], to = motion[index];
    const offset = (from.time - motion[0].time) / dt;
    const span = (to.time - from.time) / dt;
    const origin = { x: shot.x + dx * offset, y: shot.y + dy * offset };
    const segment = { previousX: from.x, previousY: from.y, x: to.x, y: to.y };
    const time = enemyImpact(origin, dx * span, dy * span, segment);
    if (time <= 1) return offset + span * time;
  }
  return Infinity;
}

function advanceProjectiles(b, dt, reactions) {
  b.projectiles = b.projectiles.filter((shot) => {
    const travel = shot.speed * dt;
    if (travel <= 0) return true;
    const dx = shot.dx * travel, dy = shot.dy * travel;
    const edge = distanceToMapEdge(shot.x, shot.y, shot.dx, shot.dy, b.level.grid);
    let impactAt = Math.min(1, edge / travel);
    let target = null;
    if (!shot.message) {
      for (const obstacle of b.obstacles) {
        const time = boxImpact(shot, dx, dy, obstacle);
        if (time <= impactAt) {
          target = obstacle;
          impactAt = time;
        }
      }
    }
    for (const enemy of b.enemies) {
      if (!isAlive(enemy)) continue;
      const time = projectileImpact(shot, dx, dy, enemy, dt);
      if (time < impactAt || (!target && time === impactAt)) {
        target = enemy;
        impactAt = time;
      }
    }
    if (target) {
      if (shot.message) hitMessage(b, target, shot, shot.x + dx * impactAt, shot.y + dy * impactAt, reactions);
      else hitEnemy(b, target, shot, shot.x + dx * impactAt, shot.y + dy * impactAt, reactions);
      return false;
    }
    if (edge <= travel) return false;
    shot.x += dx;
    shot.y += dy;
    return true;
  });
}

function skillSpeech(enemy, text, now) {
  if (!enemy.speech) return;
  enemy.speech.text = text;
  enemy.speech.until = now + 1.45;
  enemy.speech.nextAt = Math.max(enemy.speech.nextAt, enemy.speech.until);
}

function blameRecipient(b, enemy) {
  const candidates = b.enemies.filter(candidate => candidate !== enemy && isAlive(candidate) &&
    Math.hypot(candidate.x - enemy.x, candidate.y - enemy.y) <= blameRules.radius + 1e-8);
  if (!candidates.length) return null;
  // The DEV fixture can inject a fixed sequence; normal gameplay samples independently per hit.
  const random = b.blameRandom ?? Math.random;
  return candidates[Math.floor(random() * candidates.length)];
}

function updateBlame(b, enemy) {
  if (enemy.blame && (!isAlive(enemy) || !enemy.blamePan)) enemy.blame = null;
}

// All weapons use this same damage entry; each transferred hit ends at its recipient.
export function hitEnemy(b, target, attack, x, y, reactions) {
  if (b.phase !== 'running' || !isAlive(target) || !(attack.damage > 0)) return;
  const { weapon, damage, hitFeedback } = attack;
  const canThrow = target.type === 'blame-shifter' && !target.blamePan
    && b.clock + 1e-8 >= (target.blameReadyAt ?? 0);
  const recipient = canThrow ? blameRecipient(b, target) : null;
  if (recipient) {
    target.blame = { startedAt: b.clock,
      recipientOrder: recipient.spawnOrder ?? b.enemies.indexOf(recipient) };
    // Launch the reaction now; only contact of the real in-flight pan applies the saved damage.
    target.hit = 0;
    target.hitFeedback = null;
    reactions?.delete(target);
    skillSpeech(target, '这事不归我！', b.clock);
  }
  if (hitFeedback.impactDuration > 0) b.effects.push({
    type: 'impact', art: hitFeedback.impactArt, size: hitFeedback.impactSize,
    x, y, left: hitFeedback.impactDuration, total: hitFeedback.impactDuration,
    stapleLevel: hitFeedback.stapleLevel,
  });
  if (recipient) {
    const pan = { owner: target, target: recipient, x: target.x, y: target.y,
      fromX: target.x, fromY: target.y, bornAt: b.clock, expiresAt: b.clock + blameRules.maxLifetime,
      attack: { weapon, damage, hitFeedback: { ...hitFeedback } }, reacts: !!reactions };
    target.blamePan = pan;
    target.blameReadyAt = b.clock + blameRules.cooldown;
    b.blamePans.push(pan);
    return;
  }
  applyHitDamage(b, target, attack, reactions);
}

function applyHitDamage(b, target, { weapon, damage, hitFeedback }, reactions, point = target) {
  if (!target.blamePan) target.blame = null;
  target.hp = Math.max(0, target.hp - damage);
  if (target.kind === 'obstacle') {
    if (target.hp === 0) {
      for (const id of target.cells) b.tiles.set(id, 'free');
      b.obstacles = b.obstacles.filter(obstacle => obstacle !== target);
    }
  } else if (!target.hp) {
    target.blame = null;
    target.blamePan = null;
    b.kills++;
    b.gold += target.stats.reward;
    b.effects.push({ type: 'down', enemyType: target.type, x: point.x, y: point.y,
      left: .55, total: .55, facing: target.facing });
  } else {
    if (reactions && target.hit <= 0 && b.clock + 1e-8 >= target.reactionReadyAt && hitFeedback.reactionDuration > 0) {
      let candidate = reactions.get(target);
      if (!candidate || damage > candidate.damage) {
        candidate = { damage, byWeapon: new Map() };
        reactions.set(target, candidate);
      }
      if (damage === candidate.damage && !candidate.byWeapon.has(weapon))
        candidate.byWeapon.set(weapon, hitFeedback);
    }
  }
}

function releaseBlamePan(pan) {
  if (pan.owner.blamePan === pan) {
    pan.owner.blamePan = null;
    pan.owner.blame = null;
  }
}

function advanceBlamePans(b, dt, reactions) {
  b.blamePans = b.blamePans.filter(pan => {
    const target = pan.target;
    if (!b.enemies.includes(target) || target.hp <= 0) { releaseBlamePan(pan); return false; }
    const escaped = target.remaining <= 0;
    if (escaped && target.escapeAt == null) { releaseBlamePan(pan); return false; }
    const liveUntil = target.escapeAt ?? b.clock;
    const movementStart = target.movementStartedAt ?? b.clock - dt;
    const start = Math.max(b.clock - dt, pan.bornAt);
    const end = Math.min(b.clock, pan.expiresAt, liveUntil);
    const pointAt = (time, from, to) => {
      const fraction = to.time > from.time
        ? Math.max(0, Math.min(1, (time - from.time) / (to.time - from.time))) : 0;
      return { x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction };
    };
    const first = { time: movementStart, x: target.previousX ?? target.x, y: target.previousY ?? target.y };
    const last = { time: liveUntil, x: target.x, y: target.y };
    const transition = target.boostTransition;
    const points = target.chaserMotion ?? (transition ? [first, transition, last] : [first, last]);
    const segments = points.slice(1).map((point, index) => [points[index], point]);
    for (const [index, [from, to]] of segments.entries()) {
      const segmentStart = index === 0 ? start : Math.max(start, from.time);
      const segmentEnd = Math.min(end, to.time);
      const elapsed = segmentEnd - segmentStart;
      if (elapsed <= 0) continue;
      const a = pointAt(segmentStart, from, to), z = pointAt(segmentEnd, from, to);
      const moving = { previousX: a.x, previousY: a.y, x: z.x, y: z.y };
      const distance = Math.hypot(moving.x - pan.x, moving.y - pan.y);
      const travel = blameRules.speed * elapsed;
      const dx = distance > 0 ? (moving.x - pan.x) / distance * travel : 0;
      const dy = distance > 0 ? (moving.y - pan.y) / distance * travel : 0;
      const impact = enemyImpact(pan, dx, dy, moving);
      // Escape wins an exact tie; a contact earlier in the frame still applies damage.
      if (impact <= 1 && (!escaped || segmentStart + elapsed * impact < liveUntil - 1e-8)) {
        releaseBlamePan(pan);
        const point = { x: moving.previousX + (moving.x - moving.previousX) * impact,
          y: moving.previousY + (moving.y - moving.previousY) * impact };
        applyHitDamage(b, target, pan.attack, pan.reacts ? reactions : undefined, point);
        b.effects.push({ type: 'blame-contact', x: point.x, y: point.y,
          damage: pan.attack.damage, recipientHp: target.hp, left: .3, total: .3 });
        return false;
      }
      pan.x += dx;
      pan.y += dy;
    }
    if (escaped || b.clock + 1e-8 >= pan.expiresAt) { releaseBlamePan(pan); return false; }
    return true;
  });
}

function playHitReactions(b, reactions) {
  for (const [enemy, { byWeapon }] of reactions) {
    if (enemy.hp <= 0) continue;
    const choices = Array.from(byWeapon.values());
    const index = choices.length === 1 ? 0 : Math.floor(Math.random() * choices.length);
    enemy.hitFeedback = choices[index];
    enemy.hit = enemy.hitFeedback.reactionDuration;
    enemy.reactionReadyAt = b.clock + enemy.hit + rules.hitReactionProtection;
  }
}

export function beamArea(tower, grid) {
  const { weapon, level, aimX: dx, aimY: dy } = tower;
  const { width } = weapon.beam;
  const { muzzle } = weapon.levels[level];
  const x = tower.x + (weapon.w - 1) / 2 + dx * muzzle;
  const y = tower.y + (weapon.h - 1) / 2 + dy * muzzle;
  return { x, y, dx, dy, width, length: distanceToMapEdge(x, y, dx, dy, grid) };
}

function aimAt(tower, target, x, y) {
  const point = aimPoint(target, x, y);
  const dx = point.x - x, dy = point.y - y;
  const distance = Math.hypot(dx, dy);
  if (distance > 0) {
    tower.aimX = dx / distance;
    tower.aimY = dy / distance;
  }
  return distance;
}

function insideBeam(enemy, beam) {
  const x = enemy.x - beam.x, y = enemy.y - beam.y;
  const forward = x * beam.dx + y * beam.dy;
  return enemy.hp > 0 && enemy.remaining > 0 && forward >= 0 && forward <= beam.length &&
    Math.abs(x * beam.dy - y * beam.dx) <= beam.width / 2;
}

function obstacleIntersectsBeam(obstacle, beam) {
  const point = targetCenter(obstacle);
  const halfLength = beam.length / 2, halfWidth = beam.width / 2;
  const dx = Math.abs(beam.dx), dy = Math.abs(beam.dy);
  const x = point.x - (beam.x + beam.dx * halfLength);
  const y = point.y - (beam.y + beam.dy * halfLength);
  const halfW = obstacle.w / 2, halfH = obstacle.h / 2;
  return obstacle.hp > 0 &&
    Math.abs(x) <= halfW + dx * halfLength + dy * halfWidth &&
    Math.abs(y) <= halfH + dy * halfLength + dx * halfWidth &&
    Math.abs(x * beam.dx + y * beam.dy) <= halfLength + dx * halfW + dy * halfH &&
    Math.abs(x * beam.dy - y * beam.dx) <= halfWidth + dy * halfW + dx * halfH;
}

function tickBeam(b, tower, tier, dt, reactions) {
  tower.cooldown = Math.max(0, tower.cooldown - dt);
  tower.flash = Math.max(0, tower.flash - dt);
  if (!tower.fire && tower.cooldown > 0) return;
  if (!tower.fire) {
    const x = tower.x + (tower.w - 1) / 2, y = tower.y + (tower.h - 1) / 2;
    const target = findTarget(b, x, y, tier.range);
    if (target) {
      aimAt(tower, target, x, y);
      tower.fire = tower.weapon.beam.windup;
      tower.cooldown = tier.cycle;
    }
    return;
  }
  tower.fire = Math.max(0, tower.fire - dt);
  if (tower.fire > 1e-8) return;
  tower.fire = 0;
  tower.flash = tower.weapon.beam.flash;
  const beam = beamArea(tower, b.level.grid);
  b.effects.push({ type: 'beam', ...beam, level: tower.level, glow: tier.glow, left: tower.flash, total: tower.flash });
  const attack = { weapon: tower.weapon, damage: tier.damage, hitFeedback: tower.weapon.hitFeedback };
  for (const enemy of b.enemies) {
    if (insideBeam(enemy, beam))
      hitEnemy(b, enemy, attack, enemy.x, enemy.y - 0.26, reactions);
  }
  for (const obstacle of b.obstacles) {
    if (!obstacleIntersectsBeam(obstacle, beam)) continue;
    const point = targetCenter(obstacle);
    hitEnemy(b, obstacle, attack, point.x, point.y, reactions);
  }
}

function insideSector(stain, x, y) {
  const dx = x - stain.x, dy = y - stain.y;
  const distance = Math.hypot(dx, dy);
  return distance <= stain.radius + 1e-8 &&
    dx * stain.dx + dy * stain.dy >= distance * stain.halfAngleCos - 1e-8;
}

export function coffeeSlow(stains, enemy, clock) {
  let slow = 0;
  for (const stain of stains) {
    if (clock + 1e-8 < stain.expiresAt && insideSector(stain, enemy.x, enemy.y))
      slow = Math.max(slow, stain.slow);
  }
  return slow;
}

function obstacleInSector(sector, obstacle) {
  const nearest = closestObstaclePoint(obstacle, sector.x, sector.y);
  if (insideSector(sector, nearest.x, nearest.y)) return true;
  const left = obstacle.x - .5, top = obstacle.y - .5;
  for (const x of [left, left + obstacle.w]) {
    for (const y of [top, top + obstacle.h]) {
      if (insideSector(sector, x, y)) return true;
    }
  }

  // An edge of the sector can cross the box even when no corner is inside.
  const cos = sector.halfAngleCos;
  const sin = Math.sqrt(1 - cos * cos);
  for (const side of [-sin, sin]) {
    const dx = (sector.dx * cos - sector.dy * side) * sector.radius;
    const dy = (sector.dy * cos + sector.dx * side) * sector.radius;
    if (boxImpact(sector, dx, dy, obstacle) !== Infinity) return true;
  }
  return false;
}

function tickCoffeeStains(b) {
  b.coffeeStains = b.coffeeStains.filter(stain => b.clock + 1e-8 < stain.expiresAt);
  if (!b.coffeeStains.length) return;
  for (const target of [...b.enemies, ...b.obstacles]) {
    if (!isAlive(target) || b.clock + 1e-8 < (b.coffeeHitTimes.get(target) ?? 0)) continue;
    const obstacle = target.kind === 'obstacle';
    let strongest = null;
    for (const stain of b.coffeeStains) {
      if (b.clock + 1e-8 < stain.createdAt + stain.interval) continue;
      const covered = obstacle ? obstacleInSector(stain, target) : insideSector(stain, target.x, target.y);
      if (!covered) continue;
      if (!strongest || stain.damage > strongest.damage) strongest = stain;
    }
    if (!strongest) continue;
    b.coffeeHitTimes.set(target, b.clock + strongest.interval);
    const { x, y } = targetCenter(target);
    hitEnemy(b, target, strongest, x, y);
    if (!obstacle && strongest.level > 0) {
      b.effects.push({ type: 'coffee-hit', x, y, level: strongest.level, left: .28, total: .28 });
    }
  }
}

function tickCoffeeMachine(b, tower, tier, dt) {
  const { weapon } = tower;
  const { angle, windup, cycle, duration, interval } = weapon.coffee;
  const x = tower.x + (tower.w - 1) / 2, y = tower.y + (tower.h - 1) / 2;
  tower.cooldown = Math.max(0, tower.cooldown - dt);
  if (tower.target && !inRange(tower.target, x, y, tier.range)) {
    tower.target = null;
    tower.fire = 0;
  }
  if (!tower.target) {
    if (tower.cooldown > windup + 1e-8) return;
    tower.target = findTarget(b, x, y, tier.range);
    if (tower.target) {
      aimAt(tower, tower.target, x, y);
      tower.fire = windup;
    }
    return;
  }
  aimAt(tower, tower.target, x, y);
  tower.fire = Math.max(0, tower.fire - dt);
  if (tower.fire > 1e-8 || tower.cooldown > 1e-8) return;
  tower.fire = 0;
  tower.target = null;
  tower.cooldown = cycle;
  b.coffeeStains.push({
    x, y, dx: tower.aimX, dy: tower.aimY,
    angle, halfAngleCos: Math.cos(angle * Math.PI / 360),
    radius: tier.radius, slow: tier.slow, damage: tier.damage,
    weapon, hitFeedback: weapon.hitFeedback, interval,
    level: tower.level, shapePhase: Math.random() * 2 * Math.PI,
    createdAt: b.clock, expiresAt: b.clock + duration,
  });
}

function tickShredder(b, tower, tier, dt, reactions) {
  const { weapon, x, y } = tower;
  tower.cooldown = Math.max(0, tower.cooldown - dt);
  tower.flash = Math.max(0, tower.flash - dt);
  if (!tower.fire) {
    if (tower.cooldown > 0) return;
    const target = findTarget(b, x, y, tier.range);
    if (!target) return;
    aimAt(tower, target, x, y);
    tower.fire = weapon.paper.windup;
    tower.cooldown = tier.cycle;
    return;
  }
  tower.fire = Math.max(0, tower.fire - dt);
  if (tower.fire > 1e-8) return;
  tower.fire = 0;
  tower.flash = .16;
  const sector = {
    x, y, dx: tower.aimX, dy: tower.aimY, radius: tier.radius,
    halfAngleCos: Math.cos(weapon.paper.angle * Math.PI / 360),
  };
  const attack = { weapon, damage: tier.damage, hitFeedback: weapon.hitFeedback };
  b.effects.push({ type: 'paper', ...sector, seed: b.clock, angle: weapon.paper.angle, level: tower.level, left: .46, total: .46 });
  for (const enemy of b.enemies) {
    if (!isAlive(enemy) || !insideSector(sector, enemy.x, enemy.y)) continue;
    hitEnemy(b, enemy, attack, enemy.x, enemy.y, reactions);
    if (enemy.hp > 0) enemy.paperSlowUntil[tower.level] = b.clock + weapon.paper.slowDuration;
  }
  for (const obstacle of b.obstacles) {
    if (!obstacleInSector(sector, obstacle)) continue;
    const point = targetCenter(obstacle);
    hitEnemy(b, obstacle, attack, point.x, point.y, reactions);
  }
}

function tickMessageStorm(b, tower, tier, dt) {
  tower.flash = Math.max(0, tower.flash - dt);
  tower.messageNextAt ??= b.clock;
  // A sensing circle enables a full volley; it never selects a target or a direction.
  const sensed = b.enemies.some(enemy => inRange(enemy, tower.x, tower.y, tier.range));
  if (!sensed) {
    tower.messageNextAt = Math.max(tower.messageNextAt, b.clock);
    return;
  }
  while (tower.messageNextAt <= b.clock + 1e-8) {
    tower.flash = .12;
    tower.messageFlashDirections = tier.directions;
    for (let direction = 0; direction < tier.directions; direction++) {
      const bearing = direction * Math.PI * 2 / tier.directions - Math.PI / 2;
      const dx = Math.cos(bearing), dy = Math.sin(bearing);
      b.projectiles.push({
        x: tower.x + dx * .34, y: tower.y + dy * .34,
        dx, dy, speed: tier.speed, size: 19,
        damage: tier.damage, weapon: tower.weapon, hitFeedback: tower.weapon.hitFeedback,
        bornAt: tower.messageNextAt,
        message: { level: tower.level, stun: tier.stun, radius: tier.splashRadius,
          damage: tier.splashDamage, splashStun: tier.splashStun },
      });
    }
    tower.messageNextAt += tier.cycle;
  }
}

function stunEnemy(b, enemy, duration) {
  if (!isAlive(enemy) || enemy.kind === 'obstacle' || (enemy.stunUntil ?? 0) > b.clock) return;
  // Hits still deal damage during stun, but cannot refresh, extend or queue its duration.
  enemy.stunUntil = b.clock + duration;
}

function hitMessage(b, target, shot, x, y, reactions) {
  const obstacle = target.kind === 'obstacle';
  const center = obstacle ? { x, y } : targetCenter(target);
  const { message } = shot;
  hitEnemy(b, target, shot, center.x, center.y - (obstacle ? 0 : .26), reactions);
  stunEnemy(b, target, message.stun);
  const radius = obstacle ? 0 : message.radius;
  const duration = radius > 0 ? .48 : .30;
  b.effects.push({ type: 'message-burst', ...center, radius,
    level: message.level, left: duration, total: duration });
  if (!radius) return;
  const splash = { weapon: shot.weapon, damage: message.damage, hitFeedback: shot.hitFeedback };
  for (const enemy of b.enemies) {
    if (enemy === target || !isAlive(enemy)) continue;
    if (Math.hypot(enemy.x - center.x, enemy.y - center.y) > radius + 1e-8) continue;
    hitEnemy(b, enemy, splash, enemy.x, enemy.y - .26, reactions);
    stunEnemy(b, enemy, message.splashStun);
  }
}

// Each jump chooses its target when it happens, using the previous impact as its origin.
function paperclipHit(b, chain, target, reactions, age = 0) {
  const point = aimPoint(target, chain.x, chain.y);
  const hop = chain.visited.size;
  const hold = .08 + hop * .025;
  const total = hold + .28 + hop * .035;
  if (total > age) b.effects.push({
    type: 'paperclip-arc', x: chain.x, y: chain.y,
    toX: point.x, toY: point.y, hop, level: chain.level,
    seed: b.clock * 7 + chain.x * 3 + chain.y, hold,
    fromLift: chain.lift, toLift: target.kind === 'obstacle' ? 0 : .26,
    left: total - age, total,
  });
  hitEnemy(b, target, chain, point.x, point.y - (target.kind === 'obstacle' ? 0 : .26), reactions);
  chain.visited.add(target);
  chain.x = point.x;
  chain.y = point.y;
  chain.lift = target.kind === 'obstacle' ? 0 : .26;
  chain.damage *= chain.weapon.chain.decay;
  chain.remaining--;
}

function tickPaperclip(b, tower, tier, dt, reactions) {
  tower.cooldown = Math.max(0, tower.cooldown - dt);
  tower.flash = Math.max(0, tower.flash - dt);
  if (tower.cooldown > 0) return;
  const { weapon, x, y } = tower;
  const target = findTarget(b, x, y, tier.range);
  if (!target) return;
  aimAt(tower, target, x, y);
  tower.cooldown = tier.cycle;
  tower.flash = .14;
  const chain = {
    x: x + tower.aimX * tier.muzzle - tower.aimY * tier.muzzleY,
    y: y + tower.aimY * tier.muzzle + tower.aimX * tier.muzzleY, lift: 0,
    weapon, damage: tier.damage, hitFeedback: weapon.hitFeedback,
    level: tower.level, radius: tier.bounceRange, remaining: tier.hits,
    visited: new Set(), wait: weapon.chain.interval,
  };
  paperclipHit(b, chain, target, reactions);
  // Obstacles accept a direct shot, but never start or receive a bounce.
  if (target.kind !== 'obstacle') b.paperclipChains.push(chain);
}

function advancePaperclipChains(b, dt, reactions) {
  b.paperclipChains = b.paperclipChains.filter(chain => {
    chain.wait -= dt;
    while (chain.remaining > 0 && chain.wait <= 1e-8) {
      let nearest = null, nearestDistance = Infinity;
      for (const enemy of b.enemies) {
        if (!isAlive(enemy) || chain.visited.has(enemy)) continue;
        const distance = Math.hypot(enemy.x - chain.x, enemy.y - chain.y);
        if (distance <= chain.radius + 1e-8 && distance < nearestDistance) {
          nearest = enemy;
          nearestDistance = distance;
        }
      }
      if (!nearest) return false;
      paperclipHit(b, chain, nearest, reactions, Math.max(0, -chain.wait));
      chain.wait += chain.weapon.chain.interval;
    }
    return chain.remaining > 0;
  });
}

function tickStampCannon(b, tower, tier, dt) {
  const { weapon, x, y } = tower;
  tower.cooldown = Math.max(0, tower.cooldown - dt);
  tower.flash = Math.max(0, tower.flash - dt);
  if (tower.cooldown > 0) return;
  const target = findTarget(b, x, y, tier.range);
  if (!target) return;
  const point = aimPoint(target, x, y);
  aimAt(tower, target, x, y);
  tower.cooldown = tier.cycle;
  tower.flash = .18;
  b.stampShells.push({
    ...point, fromX: x + tower.aimX * .32, fromY: y + tower.aimY * .32,
    level: tower.level, radius: tier.radius, damage: tier.damage, weapon,
    hitFeedback: weapon.hitFeedback, left: weapon.stamp.flight, total: weapon.stamp.flight,
  });
}

function advanceStampShells(b, dt, reactions) {
  b.stampShells = b.stampShells.filter(shell => {
    shell.left -= dt;
    if (shell.left > 1e-8) return true;
    const { x, y, radius, level } = shell;
    const duration = shell.weapon.stamp.aftermath;
    b.effects.push({ type: 'stamp-blast', x, y, radius, level, left: duration, total: duration });
    for (const target of [...b.enemies, ...b.obstacles]) {
      if (!isAlive(target)) continue;
      const point = aimPoint(target, x, y);
      if (Math.hypot(point.x - x, point.y - y) <= radius + 1e-8) {
        const center = targetCenter(target);
        hitEnemy(b, target, shell, center.x, center.y, reactions);
      }
    }
    return false;
  });
}

export function createEnemy(level, wave, route, type, spawnOrder, clock) {
  const [x, y] = level.paths[route][0];
  const stats = enemyStats(type, wave);
  return {
    level, type, route, x, y, facing: 1, hp: stats.hp, stats, spawnOrder,
    distance: 0, remaining: Infinity, hit: 0, hitFeedback: null, reactionReadyAt: 0,
    paperSlowUntil: [0, 0, 0],
    speech: createDialogue(type, spawnOrder, clock),
  };
}

function spawnWaveEnemy(b, wave) {
  if (b.nextWaveAt !== null || b.waveSpawned >= wave.count || b.clock + 1e-8 < b.nextSpawnAt) return;
  if (!b.wavePending) {
    if (b.clock + 1e-8 < b.nextBatchAt) return;
    const maxBatch = Math.min(3, wave.count - b.waveSpawned);
    b.wavePending = wave.batchStarts?.[b.waveSpawned] ?? 1 + Math.floor(Math.random() * maxBatch);
    b.nextBatchAt = b.clock + wave.interval;
  }

  const route = b.waveSpawned % b.level.paths.length;
  const [x, y] = b.level.paths[route][0];
  if (b.enemies.some(enemy => isAlive(enemy) && Math.hypot(enemy.x - x, enemy.y - y) < rules.entranceClearance)) return;
  const type = wave.roster?.[b.waveSpawned] ?? 'office-worker';
  b.enemies.push(createEnemy(b.level, wave, route, type, b.spawned, b.clock));
  b.waveSpawned++;
  b.spawned++;
  b.wavePending--;
  const nextType = wave.roster?.[b.waveSpawned] ?? 'office-worker';
  b.nextSpawnAt = b.clock + Math.max(wave.spawnGap ?? rules.spawnGap,
    wave.spawnGapByType?.[type] ?? 0, wave.spawnGapByType?.[nextType] ?? 0);
}

export function tick(b, dt) {
  b.effects = b.effects.filter((effect) => (effect.left -= dt) > 0);
  if (!active(b)) return;
  if (b.phase !== 'running') return;
  b.clock += dt;
  if (b.nextWaveAt !== null && b.clock + 1e-8 >= b.nextWaveAt) startWave(b);
  const wave = b.level.waves[b.wave];
  spawnWaveEnemy(b, wave);
  const frameStart = b.clock - dt;
  for (const e of b.enemies) {
    e.hit = Math.max(0, e.hit - dt);
    e.previousX = e.x;
    e.previousY = e.y;
    const clock = frameStart;
    const paperLevel = e.paperSlowUntil.reduce((level, until, i) => until > clock ? i : level, -1);
    const paperSlow = weapons.shredder.levels[paperLevel]?.slow ?? 0;
    const frozenTime = Math.min(dt, Math.max(0, (e.stunUntil ?? 0) - clock));
    e.movementStartedAt = clock + frozenTime;
    const movingTime = e.meetingUntil == null ? dt - frozenTime : 0;
    const slow = Math.max(paperSlow, coffeeSlow(b.coffeeStains, e, clock));
    if (e.type === 'progress-chaser') advanceChaser(b, e, dt, slow, clock);
    else advance(e, movingTime, slow, e.movementStartedAt);
  }
  for (const enemy of b.enemies) updateBlame(b, enemy);
  const reactions = new Map();
  advanceBlamePans(b, dt, reactions);
  advanceProjectiles(b, dt, reactions);
  advanceStampShells(b, dt, reactions);
  advancePaperclipChains(b, dt, reactions);
  tickCoffeeStains(b);
  for (const t of b.towers) {
    const tier = t.weapon.levels[t.level];
    if (t.weapon.beam) {
      tickBeam(b, t, tier, dt, reactions);
      continue;
    }
    if (t.weapon.message) {
      tickMessageStorm(b, t, tier, dt);
      continue;
    }
    if (t.weapon.chain) {
      tickPaperclip(b, t, tier, dt, reactions);
      continue;
    }
    if (t.weapon.stamp) {
      tickStampCannon(b, t, tier, dt);
      continue;
    }
    if (t.weapon.paper) {
      tickShredder(b, t, tier, dt, reactions);
      continue;
    }
    if (t.weapon.coffee) {
      tickCoffeeMachine(b, t, tier, dt);
      continue;
    }
    const { damage, range } = tier;
    const x = t.x + (t.w - 1) / 2, y = t.y + (t.h - 1) / 2;
    t.fire = Math.max(0, t.fire - dt);
    t.cooldown -= dt;
    if (!t.target) {
      if (t.cooldown > 0) continue;
      t.target = findTarget(b, x, y, range);
      if (t.target) {
        aimAt(t, t.target, x, y);
        t.fire = 0.23;
      }
      continue;
    }
    if (t.fire > 0.15) continue;
    const target = inRange(b.priorityTarget, x, y, range) ? b.priorityTarget
      : inRange(t.target, x, y, range) ? t.target : findTarget(b, x, y, range);
    t.target = null;
    if (!target) {
      t.fire = 0;
      continue;
    }
    t.cooldown = t.weapon.cooldown - 0.08;
    t.fire = 0.15;
    const { speed, size, muzzle } = tier.projectile ?? levels[0].projectile;
    const distance = aimAt(t, target, x, y);
    const offset = Math.min(muzzle, distance / 2);
    const fromX = x + t.aimX * offset, fromY = y + t.aimY * offset;
    const stapleLevel = t.weapon === weapons.stapler ? t.level : undefined;
    if (stapleLevel !== undefined) {
      const duration = .13 + .025 * stapleLevel;
      b.effects.push({ type: 'staple-muzzle', x: fromX, y: fromY, dx: t.aimX, dy: t.aimY,
        stapleLevel, left: duration, total: duration });
    }
    b.projectiles.push({
      weapon: t.weapon, damage, speed, size, fromX, fromY, stapleLevel,
      dx: t.aimX, dy: t.aimY,
      art: (tier.art ?? staplerArt) + '/projectile-staple',
      x: fromX, y: fromY,
      angle: -Math.atan2(t.aimY, t.aimX) * 180 / Math.PI,
      hitFeedback: { ...(t.weapon.hitFeedback ?? weapons.stapler.hitFeedback), ...tier.impact, stapleLevel },
    });
  }
  playHitReactions(b, reactions);
  b.enemies = b.enemies.filter((e) => {
    if (!e.hp) return false;
    if (e.remaining > 0) return true;
    e.blame = null;
    e.blamePan = null;
    b.escaped++;
    b.lives = Math.max(0, b.lives - 1);
    b.effects.push({
      type: 'escape',
      x: b.level.goal[0],
      y: b.level.goal[1],
      left: 0.5,
      total: 0.5,
    });
    return false;
  });
  for (const enemy of b.enemies) {
    updateBlame(b, enemy);
    if (b.lives > 0) updateMeeting(b, enemy, b.clock);
    updateDialogue(enemy, b.clock);
  }
  if (!isAlive(b.priorityTarget)) b.priorityTarget = null;
  if (!b.lives) {
    b.phase = 'lost';
    b.blamePans.length = 0;
    for (const enemy of b.enemies) {
      enemy.blame = null;
      enemy.blamePan = null;
      enemy.meetingUntil = null;
      enemy.meetingDirection = null;
      enemy.meetingBoostUntil = null;
      if (enemy.type === 'progress-chaser') enemy.chaserPhase = 'rest';
      if (['meeting-caller', 'progress-chaser'].includes(enemy.type) && enemy.speech) enemy.speech.until = b.clock;
    }
    b.effects = b.effects.filter(effect => !effect.type.startsWith('blame-') && effect.type !== 'meeting-invite');
    b.projectiles.length = 0;
    b.stampShells.length = 0;
    b.paperclipChains.length = 0;
    b.coffeeStains.length = 0;
  }
  else if (b.nextWaveAt === null && b.waveSpawned === wave.count && !b.enemies.length) {
    if (b.wave + 1 === b.level.waves.length) {
      b.phase = 'clockout';
      b.blamePans.length = 0;
      b.effects = b.effects.filter(effect => !effect.type.startsWith('blame-') && effect.type !== 'meeting-invite');
      b.projectiles.length = 0;
      b.stampShells.length = 0;
      b.paperclipChains.length = 0;
      b.coffeeStains.length = 0;
    }
    else b.nextWaveAt = b.clock + rules.waveBreak;
  }
}
