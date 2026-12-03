import assert from 'node:assert/strict';
import test from 'node:test';
import { enemyStats, hitEnemy, newBattle, place, progressChaserTiming, tick, upgrade, waves, weapons } from '../assets/scripts/battle/battle.js';
import { createProgressChaserCase } from '../assets/scripts/debug/progress-chaser-case.js';
import { createDialogue } from '../assets/scripts/battle/enemy-dialogue.js';

function setup(distance = 0, phase = 'entry', until = null) {
  const battle = newBattle();
  battle.phase = 'running';
  battle.nextSpawnAt = Infinity;
  battle.questionRandom = () => 0;
  const stats = enemyStats('progress-chaser', waves[0]);
  const enemy = { type: 'progress-chaser', route: 0, x: distance, y: 2, distance, remaining: 25 - distance,
    hp: stats.hp, stats, facing: 1, hit: 0, reactionReadyAt: 0, paperSlowUntil: [0, 0, 0],
    speech: createDialogue('progress-chaser', 0, 0), chaserPhase: phase, chaserUntil: until };
  battle.enemies = [enemy];
  return { battle, enemy };
}

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

test('PQ-01: a long frame splits the entry, sprint, rest and next sprint', () => {
  const { battle, enemy } = setup();
  tick(battle, 3);
  assert.equal(enemy.chaserPhase, 'rest');
  near(enemy.distance, 4.52);
  near(enemy.chaserUntil, 4.85);
  tick(battle, 2);
  assert.equal(enemy.chaserPhase, 'sprint');
  near(enemy.distance, 4.88);
});

test('PQ-02: all three questions play before reshuffling, with no repeated phrase at the boundary', () => {
  const { battle, enemy } = setup(1);
  tick(battle, 0);
  const lines = [enemy.lastQuestion];
  for (let cycle = 0; cycle < 3; cycle++) {
    tick(battle, 3.6);
    lines.push(enemy.lastQuestion);
  }
  assert.equal(new Set(lines.slice(0, 3)).size, 3);
  assert.notEqual(lines[2], lines[3]);
});

test('PQ-03: meeting and sprint boosts share the cap, and a meeting invite expires during rest', () => {
  const { battle, enemy } = setup(1, 'sprint', 1.1);
  enemy.meetingBoostUntil = 2.5;
  tick(battle, 1.1);
  near(enemy.distance, 3.64);
  tick(battle, progressChaserTiming(enemy.stats.speed).rest);
  assert.equal(enemy.chaserPhase, 'sprint');
  near(enemy.distance, 3.64);
});

test('PQ-04: stun eats sprint time and a stunned rest waits before restarting', () => {
  const { battle, enemy } = setup(5, 'sprint', .2);
  enemy.stunUntil = 2.9;
  tick(battle, 2.8);
  near(enemy.distance, 5);
  assert.equal(enemy.chaserPhase, 'rest');
  tick(battle, .2);
  near(enemy.distance, 5.24);
  assert.equal(enemy.chaserPhase, 'sprint');
  near(enemy.chaserUntil, 2.9 + 3.52 / 2.4);
});

test('PQ-05: shredder slow crosses a rest boundary and applies after the speed cap', () => {
  const { battle, enemy } = setup(5, 'rest', .1);
  enemy.paperSlowUntil[2] = .8;
  tick(battle, .3);
  near(enemy.distance, 5 + .2 * 2.4 * .74);
});

const weaponCases = [
  ['ST', 'stapler', [12, 18, 27]], ['PR', 'projector', [10, 13, 16]],
  ['MS', 'messageStorm', [3, 4, 5]], ['PC', 'paperclip', [16, 21, 27]],
  ['SC', 'stampCannon', [18, 23, 29]], ['SH', 'shredder', [15, 19, 23]],
  ['CF', 'coffeeMachine', [1, 1, 1]],
];

for (const [id, weaponKey, damage] of weaponCases) {
  for (const [level, expected] of damage.entries()) {
    test(`${id}-${level + 1}: a weapon attacks a resting chaser without interruption`, () => {
      const { battle, enemy } = setup(5, 'rest', 2);
      assert.ok(place(battle, 5, 3, weapons[weaponKey]));
      for (let tier = 0; tier < level; tier++) assert.ok(upgrade(battle, battle.towers[0]));
      for (let frame = 0; frame < 120 && enemy.hp === 81; frame++) tick(battle, 1 / 60);
      assert.equal(enemy.hp, 81 - expected);
      near(enemy.distance, 5);
      if (id === 'MS') assert.ok(enemy.stunUntil > battle.clock);
      if (id === 'SH') assert.ok(enemy.paperSlowUntil[level] > battle.clock);
    });
  }
}

test('the meeting caller uses the normal wave speed and the chaser keeps its speed and health', () => {
  assert.deepEqual(waves.map(wave => enemyStats('progress-chaser', wave).hp), [81, 98, 124]);
  assert.deepEqual(waves.map(wave => enemyStats('progress-chaser', wave).speed), [.8, .85, .9]);
  assert.deepEqual(waves.map(wave => enemyStats('meeting-caller', wave).speed), [.7, .75, .8]);
  assert.equal(waves[0].roster[6], 'progress-chaser');
  assert.equal(waves[0].roster[14], 'progress-chaser');
});

for (const mode of ['showcase', 'stun', 'impact', 'slow']) {
  test(`preview ${mode} runs normal battle rules and reaches the first sprint`, () => {
    const battle = createProgressChaserCase(mode, 2);
    const enemy = battle.enemies[0];
    for (let frame = 0; frame < 60; frame++) tick(battle, 1 / 60);
    assert.equal(enemy.chaserPhase, 'sprint');
    const afterEntry = enemy.distance;
    for (let frame = 0; frame < 420 && enemy.hp > 0; frame++) tick(battle, 1 / 60);
    assert.ok(enemy.distance > afterEntry);
    if (mode === 'showcase') assert.equal(enemy.hp, 81);
    else assert.ok(enemy.hp < 81);
  });
}

test('PQ-06: a chaser sprint does not change a coworker or another chaser’s phase', () => {
  const { battle, enemy } = setup(1);
  const coworker = { ...setup(2).enemy, type: 'office-worker', stats: waves[0] };
  const other = setup(3, 'rest', 1).enemy;
  battle.enemies.push(coworker, other);
  tick(battle, .5);
  near(enemy.distance, 2.2);
  near(coworker.distance, 2.35);
  near(other.distance, 3);
});

test('PQ-07: an in-flight pan catches the chaser after he switches from sprint to rest', () => {
  const { battle, enemy } = setup(2, 'sprint', .05);
  const sender = { ...setup(1.2).enemy, type: 'blame-shifter', stats: { ...waves[0], speed: 0 } };
  battle.enemies.push(sender);
  hitEnemy(battle, sender, { damage: 12, weapon: weapons.stapler, hitFeedback: weapons.stapler.hitFeedback },
    sender.x, sender.y, new Map());
  assert.equal(battle.blamePans[0]?.target, enemy);
  tick(battle, .2);
  assert.equal(enemy.hp, 81);
  assert.equal(enemy.chaserPhase, 'rest');
  tick(battle, .3);
  near(enemy.distance, 2.12);
  assert.equal(enemy.hp, 69);
  assert.equal(battle.blamePans.length, 0);
});

test('a full chaser cycle travels one grid cell farther than a normal coworker', () => {
  for (const wave of waves) {
    const { battle, enemy } = setup(1);
    enemy.stats = enemyStats('progress-chaser', wave);
    tick(battle, 3.6);
    near(enemy.distance - 1, wave.speed * 3.6 + 1);
  }
});
