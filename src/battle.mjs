import {
  paths,
  lengths,
  goal,
  key,
  footprint,
  createLevelTiles,
} from './level-one.mjs';
import { createDialogue, updateDialogue } from './enemy-dialogue.mjs';

export const levels = [
  { cost: 40, damage: 12, range: 2.6 },
  { cost: 45, damage: 18, range: 2.9 },
  { cost: 75, damage: 27, range: 3.3 },
];
export const weapons = {
  stapler: {
    name: '订书机',
    sprite: 'stapler',
    w: 1,
    h: 1,
    levels,
    cooldown: 0.55,
  },
};
export const waves = [
  {
    title: '第一批同事',
    count: 4,
    interval: 5,
    hp: 95,
    speed: 0.7,
    reward: 16,
  },
  {
    title: '第二批同事',
    count: 6,
    interval: 4,
    hp: 115,
    speed: 0.75,
    reward: 18,
  },
  {
    title: '最后一批同事',
    count: 8,
    interval: 2.5,
    hp: 145,
    speed: 0.8,
    reward: 22,
  },
];
export const rules = {
  gold: 100,
  lives: 5,
  clearCost: 8,
  clearTime: 2,
  waveBreak: 8,
  waveWarning: 2,
  enemies: waves.reduce((sum, w) => sum + w.count, 0),
};

export function newBattle() {
  return {
    tiles: createLevelTiles(),
    gold: rules.gold,
    lives: rules.lives,
    enemies: [],
    towers: [],
    effects: [],
    phase: 'ready',
    clock: 0,
    wave: 0,
    waveStartedAt: 0,
    waveSpawned: 0,
    nextWaveAt: null,
    spawned: 0,
    kills: 0,
    escaped: 0,
    job: null,
  };
}
const active = (b) => b.phase === 'ready' || b.phase === 'running';
export function canPlace(b, x, y, weapon = weapons.stapler) {
  return (
    active(b) &&
    b.gold >= weapon.levels[0].cost &&
    footprint(x, y, weapon.w, weapon.h).every(
      (id) => b.tiles.get(id) === 'free',
    )
  );
}
export function place(b, x, y, weapon = weapons.stapler) {
  if (!canPlace(b, x, y, weapon)) return false;
  b.gold -= weapon.levels[0].cost;
  const { w, h } = weapon;
  const tower = {
    type: 'tower',
    x,
    y,
    w,
    h,
    weapon,
    level: 0,
    cooldown: 0,
    fire: 0,
    target: null,
    cells: footprint(x, y, w, h),
  };
  for (const id of tower.cells) b.tiles.set(id, tower);
  b.towers.push(tower);
  return true;
}
export function upgrade(b, tower) {
  const next = tower.weapon.levels[tower.level + 1];
  if (
    !active(b) ||
    !next ||
    b.gold < next.cost ||
    !b.towers.includes(tower) ||
    b.job?.object === tower
  )
    return false;
  b.gold -= next.cost;
  tower.level++;
  return true;
}
export function removalCost(object) {
  return object.cells.length * rules.clearCost;
}

export function canRemove(b, object) {
  return (
    active(b) &&
    Boolean(object?.cells) &&
    !b.job &&
    b.gold >= removalCost(object) &&
    object.cells.every((id) => b.tiles.get(id) === object)
  );
}

export function clear(b, object) {
  if (!canRemove(b, object)) return false;
  // Leave every cell occupied until the job finishes. This also blocks rebuilding mid-job.
  b.gold -= removalCost(object);
  const total = object.cells.length * rules.clearTime;
  b.job = { object, total, left: total };
  return true;
}
export function clockOut(b) {
  if (b.phase === 'clockout') b.phase = 'won';
}
export function startWave(b) {
  if (b.phase === 'ready') {
    b.phase = 'running';
  } else if (b.phase === 'running' && b.nextWaveAt !== null && b.wave + 1 < waves.length) {
    b.wave++;
  } else {
    return false;
  }
  b.waveStartedAt = b.clock;
  b.waveSpawned = 0;
  b.nextWaveAt = null;
  return true;
}

function advance(enemy, dt) {
  const path = paths[enemy.route],
    segments = lengths[enemy.route];
  enemy.distance += enemy.stats.speed * dt;
  let remaining = enemy.distance;
  for (let i = 0; i < segments.length; i++) {
    const length = segments[i];
    if (remaining <= length) {
      const [x, y] = path[i],
        [a, b] = path[i + 1];
      if (a !== x) enemy.facing = Math.sign(a - x);
      enemy.x = x + ((a - x) * remaining) / length;
      enemy.y = y + ((b - y) * remaining) / length;
      enemy.remaining =
        segments.slice(i).reduce((sum, n) => sum + n, 0) - remaining;
      return;
    }
    remaining -= length;
  }
  enemy.remaining = 0;
}
export function tick(b, dt) {
  b.effects = b.effects.filter((effect) => (effect.left -= dt) > 0);
  if (!active(b)) return;
  if (b.job && (b.job.left -= dt) <= 0) {
    for (const id of b.job.object.cells) b.tiles.set(id, 'free');
    b.towers = b.towers.filter((t) => t !== b.job.object);
    b.job = null;
  }
  if (b.phase !== 'running') return;
  b.clock += dt;
  if (b.nextWaveAt !== null) {
    if (b.clock + 1e-8 >= b.nextWaveAt) startWave(b);
    return;
  }
  const stats = waves[b.wave];
  while (b.waveSpawned < stats.count &&
         b.clock - b.waveStartedAt + 1e-8 >= rules.waveWarning + b.waveSpawned * stats.interval) {
    const route = b.waveSpawned % paths.length;
    b.enemies.push({
      route,
      x: paths[route][0][0],
      y: paths[route][0][1],
      facing: 1,
      hp: stats.hp,
      stats,
      distance: 0,
      remaining: Infinity,
      hit: 0,
      speech: createDialogue('office-worker', b.spawned, b.clock),
    });
    b.waveSpawned++;
    b.spawned++;
  }
  for (const e of b.enemies) {
    e.hit = Math.max(0, e.hit - dt);
    advance(e, dt);
  }
  for (const t of b.towers) {
    if (b.job?.object === t) continue;
    const { damage, range } = t.weapon.levels[t.level];
    const x = t.x + (t.w - 1) / 2,
      y = t.y + (t.h - 1) / 2;
    t.fire = Math.max(0, t.fire - dt);
    t.cooldown -= dt;
    if (!t.target) {
      if (t.cooldown > 0) continue;
      for (const e of b.enemies) {
        if (e.hp <= 0 || e.remaining <= 0 || Math.hypot(x - e.x, y - e.y) > range) continue;
        if (!t.target || e.remaining < t.target.remaining) t.target = e;
      }
      if (t.target) t.fire = 0.23;
      continue;
    }
    if (t.fire > 0.15) continue;
    const target = t.target;
    t.target = null;
    if (target.hp <= 0 || target.remaining <= 0 || Math.hypot(x - target.x, y - target.y) > range) {
      t.fire = 0;
      continue;
    }
    target.hp = Math.max(0, target.hp - damage);
    target.hit = 0.18;
    t.cooldown = t.weapon.cooldown - 0.08;
    t.fire = 0.15;
    b.effects.push({
      type: 'shot',
      x,
      y,
      toX: target.x,
      toY: target.y,
      left: 0.14,
      total: 0.14,
    });
    b.effects.push({
      type: 'impact',
      x: target.x,
      y: target.y,
      left: 0.22,
      total: 0.22,
    });
    if (!target.hp) {
      b.kills++;
      b.gold += target.stats.reward;
      b.effects.push({
        type: 'down',
        x: target.x,
        y: target.y,
        left: 0.55,
        total: 0.55,
        facing: target.facing,
      });
    }
  }
  b.enemies = b.enemies.filter((e) => {
    if (!e.hp) return false;
    if (e.remaining > 0) return true;
    b.escaped++;
    b.lives = Math.max(0, b.lives - 1);
    b.effects.push({
      type: 'escape',
      x: goal[0],
      y: goal[1],
      left: 0.5,
      total: 0.5,
    });
    return false;
  });
  for (const enemy of b.enemies) updateDialogue(enemy, b.clock);
  if (!b.lives) b.phase = 'lost';
  else if (b.waveSpawned === stats.count && !b.enemies.length) {
    if (b.wave + 1 === waves.length) b.phase = 'clockout';
    else b.nextWaveAt = b.clock + rules.waveBreak;
  }
}
