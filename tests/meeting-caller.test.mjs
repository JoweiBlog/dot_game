import assert from 'node:assert/strict';
import test from 'node:test';
import { hitEnemy, newBattle, tick, weapons } from '../assets/scripts/battle/battle.js';
import { createDialogue } from '../assets/scripts/battle/enemy-dialogue.js';

function enemy(distance, type = 'office-worker', speed = .7, route = 0) {
  return { type, route, distance, remaining: 1, hp: 95, hit: 0, facing: 1,
    stats: { hp: 95, speed, reward: 16 }, paperSlowUntil: [0, 0, 0],
    speech: createDialogue(type, 0, 0) };
}

function battleWith(...enemies) {
  const battle = newBattle();
  battle.phase = 'running';
  battle.nextSpawnAt = Infinity;
  battle.enemies = enemies;
  battle.meetingRandom = () => 0;
  tick(battle, 0);
  return battle;
}

test('MC-01: samples three on-road teammates from behind, across routes and distances', () => {
  const caller = enemy(18, 'meeting-caller', 0);
  const distant = enemy(1, 'office-worker', .7, 1);
  const nearby = enemy(15, 'blame-shifter', .7);
  const otherCaller = enemy(16, 'meeting-caller', 0);
  otherCaller.nextMeetingAt = Infinity;
  const extra = enemy(17);
  const ahead = enemy(19);
  const entrance = enemy(0, 'office-worker', 0);
  const battle = battleWith(caller, distant, nearby, otherCaller, extra, ahead, entrance);
  tick(battle, .44);
  assert.equal(distant.meetingBoostUntil, undefined);
  tick(battle, .01);
  for (const target of [distant, nearby, otherCaller]) {
    assert.ok(Math.abs(target.meetingBoostUntil - 1.95) < 1e-8);
  }
  for (const target of [extra, ahead, entrance]) assert.equal(target.meetingBoostUntil, undefined);
  assert.equal(battle.effects.filter(effect => effect.type === 'meeting-invite').length, 3);
  const before = distant.distance;
  tick(battle, .1);
  assert.ok(Math.abs(distant.distance - before - .21) < 1e-8);
  assert.equal(distant.y, 6);
});

test('MC-02: boosts for 1.5 seconds, caps all enemies, and splits a frame at expiry', () => {
  const caller = enemy(15, 'meeting-caller', 0);
  const slow = enemy(2);
  const fast = enemy(4, 'blame-shifter', 1.2);
  const ahead = enemy(16, 'office-worker', 4);
  const battle = battleWith(caller, slow, fast, ahead);
  tick(battle, .45);
  const starts = [slow.distance, fast.distance, ahead.distance];
  tick(battle, 1.75);
  assert.ok(Math.abs(slow.distance - starts[0] - (1.5 * 2.1 + .25 * .7)) < 1e-8);
  assert.ok(Math.abs(fast.distance - starts[1] - (1.5 * 2.4 + .25 * 1.2)) < 1e-8);
  assert.ok(Math.abs(ahead.distance - starts[2] - 1.75 * 2.4) < 1e-8);
});

test('MC-03: starts another windup eight seconds after a successful invitation', () => {
  const caller = enemy(19, 'meeting-caller', 0);
  const target = enemy(2);
  const battle = battleWith(caller, target);
  tick(battle, .45);
  tick(battle, 7.99);
  assert.equal(caller.meetingUntil, null);
  tick(battle, .01);
  assert.ok(Math.abs(caller.meetingUntil - 8.9) < 1e-8);
  tick(battle, .45);
  assert.ok(Math.abs(target.meetingBoostUntil - 10.4) < 1e-8);
});

test('MC-04: stun cancels a windup and consumes time on an active boost', () => {
  const caller = enemy(12, 'meeting-caller');
  const rear = enemy(3, 'blame-shifter');
  const battle = battleWith(caller, rear);
  caller.stunUntil = .3;
  tick(battle, .1);
  assert.equal(caller.meetingUntil, null);
  tick(battle, .2);
  assert.ok(caller.meetingUntil > battle.clock);
  tick(battle, .45);
  const previous = rear.distance;
  rear.stunUntil = battle.clock + 1.5;
  tick(battle, 1.6);
  assert.ok(Math.abs(rear.distance - previous - .07) < 1e-8);
});

const weaponCases = [
  ['ST', 'stapler', [12, 18, 27]],
  ['PR', 'projector', [10, 13, 16]],
  ['MS', 'messageStorm', [3, 4, 5]],
  ['PC', 'paperclip', [16, 21, 27]],
  ['SC', 'stampCannon', [18, 23, 29]],
  ['SH', 'shredder', [15, 19, 23]],
  ['CF', 'coffeeMachine', [1, 1, 1]],
];

for (const [prefix, id, damage] of weaponCases) {
  for (const [level, expected] of damage.entries()) {
    test(`${prefix}-${level + 1}: ${id} first damage against an isolated caller`, () => {
      const caller = enemy(5, 'meeting-caller', 0);
      const battle = battleWith(caller);
      const weapon = weapons[id];
      battle.towers.push({ x: 5, y: 3, w: 1, h: 1, weapon, level,
        aimX: 0, aimY: -1, fire: 0, flash: 0, cooldown: 0 });
      for (let frame = 0; frame < 120 && caller.hp === 95; frame++) tick(battle, 1 / 60);
      assert.equal(caller.hp, 95 - expected);
      assert.ok(caller.meetingUntil == null);
      if (id === 'messageStorm') assert.ok(caller.stunUntil > battle.clock);
      if (id === 'shredder') assert.ok(caller.paperSlowUntil[level] > battle.clock);
    });
  }
}

test('MC-05: a flying pan can kill its caller recipient before the invitation', () => {
  const caller = enemy(5, 'meeting-caller', 0);
  const shifter = enemy(5.4, 'blame-shifter', 0);
  const runner = enemy(2, 'office-worker', 0);
  const battle = battleWith(caller, shifter, runner);
  hitEnemy(battle, shifter, { damage: 95, hitFeedback: weapons.stapler.hitFeedback },
    shifter.x, shifter.y, new Map());
  assert.equal(battle.blamePans[0].target, caller);
  for (let frame = 0; frame < 27; frame++) tick(battle, 1 / 60);
  assert.equal(caller.hp, 0);
  assert.equal(shifter.hp, 95);
  assert.equal(runner.meetingBoostUntil, undefined);
});

test('MX-1: slow effects on a runner use the larger reduction and recover after expiry', () => {
  const runner = enemy(3);
  const battle = battleWith(runner);
  runner.meetingBoostUntil = 1.5;
  const coffee = weapons.coffeeMachine;
  battle.coffeeStains.push({ x: 3, y: 2, dx: 1, dy: 0, radius: 3, halfAngleCos: 0,
    slow: .30, damage: 2, weapon: coffee, hitFeedback: coffee.hitFeedback,
    interval: .5, createdAt: 0, expiresAt: .2 });
  runner.paperSlowUntil[2] = .4;
  tick(battle, .2);
  assert.ok(Math.abs(runner.distance - (3 + .2 * 2.1 * .70)) < 1e-8);
  const afterCoffee = runner.distance;
  tick(battle, .2);
  assert.ok(Math.abs(runner.distance - (afterCoffee + .2 * 2.1 * .74)) < 1e-8);
  const afterPaper = runner.distance;
  tick(battle, .2);
  assert.ok(Math.abs(runner.distance - (afterPaper + .2 * 2.1)) < 1e-8);
});

test('MC-06: excludes teammates that die before release and removes boosted teammates at the exit', () => {
  const caller = enemy(24.9, 'meeting-caller', 0);
  const dead = enemy(23, 'office-worker', 0);
  const runner = enemy(24, 'office-worker', .7);
  const battle = battleWith(caller, dead, runner);
  hitEnemy(battle, dead, { damage: 95, hitFeedback: weapons.stapler.hitFeedback },
    dead.x, dead.y, new Map());
  tick(battle, .45);
  assert.equal(dead.meetingBoostUntil, undefined);
  assert.ok(runner.meetingBoostUntil > battle.clock);
  tick(battle, .4);
  assert.ok(!battle.enemies.includes(runner));
  assert.equal(battle.escaped, 1);
});

test('MC-07: a boosted runner escapes before a pan that would hit at the averaged speed', () => {
  const cases = [[24.85, 20.44, .2], [24.7, 20.67, .3]];
  for (const [progress, panX, duration] of cases) {
    for (const frames of [[duration], [.05, .05, duration - .1]]) {
      const caller = enemy(22.5, 'blame-shifter', 0);
      const runner = enemy(progress);
      runner.hp = 10;
      runner.meetingBoostUntil = .1;
      const battle = battleWith(caller, runner);
      hitEnemy(battle, caller, { damage: 12, hitFeedback: weapons.stapler.hitFeedback },
        caller.x, caller.y, new Map());
      // The first runner exits during the boost. The second exits after it expires.
      Object.assign(battle.blamePans[0], { x: panX, y: 5 });
      for (const frame of frames) tick(battle, frame);
      assert.equal(runner.hp, 10);
      assert.equal(battle.escaped, 1);
      assert.equal(battle.kills, 0);
      assert.equal(battle.blamePans.length, 0);
    }
  }
});

test('MC-08: losing clears a pending invitation and an active boost', () => {
  const caller = enemy(5, 'meeting-caller');
  const runner = enemy(2);
  const battle = battleWith(caller, runner);
  assert.ok(caller.meetingUntil > battle.clock);
  assert.ok(caller.speech.until > battle.clock);
  runner.meetingBoostUntil = 1.5;
  battle.lives = 1;
  battle.enemies.push(enemy(24.99));
  battle.effects.push({ type: 'meeting-invite', left: .24 });
  tick(battle, .02);
  assert.equal(battle.phase, 'lost');
  assert.equal(caller.meetingUntil, null);
  assert.equal(caller.meetingDirection, null);
  assert.equal(caller.speech.until, battle.clock);
  assert.equal(runner.meetingBoostUntil, null);
  assert.ok(!battle.effects.some(effect => effect.type === 'meeting-invite'));
});
