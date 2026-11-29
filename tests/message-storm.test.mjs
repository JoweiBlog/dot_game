import assert from 'node:assert/strict';
import test from 'node:test';
import { newBattle, tick, weapons, selectPriorityTarget, upgrade, clear, place, removalRefund } from '../src/battle.mjs';
import { createDialogue } from '../src/enemy-dialogue.mjs';

const weapon = weapons.messageStorm;
function enemy(x = 2, type = 'office-worker', speed = 0) {
  return { type, route: 0, x, y: 2, distance: x, remaining: 30 - x,
    hp: 100, stats: { hp: 100, speed, reward: 7 }, hit: 0, facing: 1,
    reactionReadyAt: 0, paperSlowUntil: [0, 0, 0],
    speech: createDialogue(type, 0, 0) };
}
function setup(level = 0, enemies = [enemy()]) {
  const b = newBattle();
  b.phase = 'running'; b.waveStartedAt = 100; b.obstacles = []; b.enemies = enemies;
  const tower = { type: 'tower', x: 2, y: 3, w: 1, h: 1, weapon, level,
    aimX: 1, aimY: 0, fire: 0, flash: 0, cooldown: 0, cells: ['2,3'] };
  b.tiles.set('2,3', tower); b.towers = [tower];
  return { b, tower, enemies };
}
function frames(b, duration) {
  for (let time = 0; time < duration - 1e-8; time += 1 / 60) tick(b, Math.min(1 / 60, duration - time));
}
function directShot(b, target, level = 0, overrides = {}) {
  const tier = weapon.levels[level];
  b.projectiles.push({ x: target.x, y: target.y + .4, dx: 0, dy: -1,
    speed: 7, distanceLeft: 4, damage: tier.damage, weapon, hitFeedback: weapon.hitFeedback,
    message: { level, stun: tier.stun, radius: tier.splashRadius, damage: tier.splashDamage, splashStun: tier.splashStun },
    ...overrides });
}

for (let level = 0; level < 3; level++) {
  const tier = weapon.levels[level];
  test(`V${level + 1} emits ${tier.directions} fixed clockwise directions with a stable same-direction cycle`, () => {
    const { b } = setup(level, [enemy(3.7)]);
    const shots = [];
    tick(b, .01); shots.push(...b.projectiles); b.projectiles = [];
    for (let i = 0; i < tier.directions; i++) {
      tick(b, tier.cycle / tier.directions);
      shots.push(...b.projectiles); b.projectiles = [];
    }
    assert.equal(shots.length, tier.directions + 1);
    shots.forEach((s, i) => {
      const angle = -Math.PI / 2 + (i % tier.directions) * Math.PI * 2 / tier.directions;
      assert.ok(Math.abs(s.dx - Math.cos(angle)) < 1e-8);
      assert.ok(Math.abs(s.dy - Math.sin(angle)) < 1e-8);
    });
    assert.ok(Math.abs(shots.at(-1).bornAt - shots[0].bornAt - tier.cycle) < 1e-8);
  });
  test(`V${level + 1} catches up elapsed slots without changing their scheduled cadence`, () => {
    const { b } = setup(level, [enemy(3.7)]);
    tick(b, .01); b.projectiles = [];
    tick(b, tier.cycle);
    assert.equal(b.projectiles.length, tier.directions);
    b.projectiles.forEach((s, i) => assert.ok(Math.abs(s.bornAt - .01 - (i + 1) * tier.cycle / tier.directions) < 1e-8));
  });
  for (const type of ['office-worker', 'blame-shifter']) {
    test(`V${level + 1} directly damages and stuns ${type}, independently of hit-reaction protection`, () => {
      const target = enemy(2, type, .75);
      const { b } = setup(level, [target]); b.towers = [];
      target.reactionReadyAt = 999;
      directShot(b, target, level);
      tick(b, .03);
      assert.equal(target.hp, 100 - tier.damage);
      assert.ok(Math.abs(target.stunUntil - b.clock - tier.stun) < 1e-8);
      const distance = target.distance;
      frames(b, tier.stun - .05);
      assert.equal(target.distance, distance);
      frames(b, .10);
      assert.ok(target.distance > distance);
    });
  }
}

test('no enemy or only a selected obstacle cannot trigger fixed-direction firing', () => {
  const { b } = setup(0, []);
  const obstacle = { kind: 'obstacle', x: 2, y: 2, w: 1, h: 1, hp: 100, cells: [] };
  b.obstacles = [obstacle]; selectPriorityTarget(b, obstacle);
  frames(b, 1);
  assert.equal(b.projectiles.length, 0);
  assert.equal(obstacle.hp, 100);
});

test('sensing boundary is inclusive and priority targets never change direction', () => {
  for (const gap of [-.001, 0, .001]) {
    const x = 2 + Math.sqrt(weapon.levels[0].range ** 2 - 1) + gap;
    const target = enemy(x);
    const { b } = setup(0, [target]); selectPriorityTarget(b, target);
    tick(b, .01);
    assert.equal(b.projectiles.length, gap <= 0 ? 1 : 0);
    if (gap <= 0) assert.equal(b.projectiles[0].dy, -1);
  }
});

test('leaving sensing circle stops emission, resumes the pending direction and never bursts missed slots', () => {
  const target = enemy(3.7);
  const { b, tower } = setup(0, [target]);
  tick(b, .01); b.projectiles = [];
  b.enemies = []; tick(b, 10);
  assert.equal(b.projectiles.length, 0);
  b.enemies = [target]; tick(b, .01);
  assert.equal(b.projectiles.length, 1);
  assert.ok(Math.abs(b.projectiles[0].dx - 1) < 1e-8);
  assert.equal(tower.messageAngle, 180);
});

test('a fixed shot misses an off-axis sensed enemy and expires at its independent range', () => {
  const { b, tower, enemies } = setup(0, [enemy(3.7)]);
  tower.messageAngle = 90;
  tick(b, .01); const shot = b.projectiles[0];
  b.towers = [];
  frames(b, weapon.levels[0].flightRange / 7 + .05);
  assert.equal(enemies[0].hp, 100);
  assert.equal(b.projectiles.length, 0);
  assert.ok(shot.distanceLeft === 0);
});

for (const level of [0, 1]) {
  test(`V${level + 1} bubble burst has no area damage or secondary stun`, () => {
    const targets = [enemy(), enemy(2.5)];
    const { b } = setup(level, targets); b.towers = [];
    directShot(b, targets[0], level); tick(b, .03);
    assert.equal(targets[1].hp, 100);
    assert.equal(targets[1].stunUntil, undefined);
    assert.equal(b.effects.find(e => e.type === 'message-burst').radius, 0);
  });
}

test('V3 splash excludes its direct target and applies weaker stun once within the exact radius', () => {
  const targets = [enemy(), enemy(2.5), enemy(2.85), enemy(2.851)];
  const { b } = setup(2, targets); b.towers = [];
  directShot(b, targets[0], 2); tick(b, .03);
  assert.deepEqual(targets.map(t => t.hp), [95, 98, 98, 100]);
  assert.ok(Math.abs(targets[0].stunUntil - b.clock - 1.8) < 1e-8);
  assert.ok(Math.abs(targets[1].stunUntil - b.clock - .7) < 1e-8);
  assert.equal(targets[3].stunUntil, undefined);
  assert.equal(b.effects.filter(e => e.type === 'message-burst').length, 1);
});

test('repeated stun extends to a deadline without adding durations or shortening a longer existing stun', () => {
  const target = enemy(); const { b } = setup(2, [target]); b.towers = [];
  directShot(b, target, 2); tick(b, .03);
  const end = target.stunUntil;
  directShot(b, target, 0); tick(b, .03);
  assert.equal(target.stunUntil, end);
  frames(b, 1);
  directShot(b, target, 2); tick(b, .03);
  assert.ok(Math.abs(target.stunUntil - b.clock - 1.8) < 1e-8);
});

test('stun expiry restores only the unfrozen part of the frame and still applies coffee slow', () => {
  const target = enemy(2, 'office-worker', 1);
  const { b } = setup(0, [target]); b.towers = [];
  target.stunUntil = .05;
  b.coffeeStains.push({x:2,y:2,dx:1,dy:0,halfAngleCos:-1,radius:5,slow:.6,createdAt:0,expiresAt:1,interval:.5});
  tick(b, .1);
  assert.ok(Math.abs(target.distance - 2 - .05 * .4) < 1e-8);
});

test('V3 projectile intercepted by furniture only deals direct damage and does not stun or splash', () => {
  const target = enemy(2.5); const { b } = setup(2, [target]); b.towers = [];
  const obstacle = { kind:'obstacle',x:2,y:2,w:1,h:1,hp:100,cells:[] };
  b.obstacles = [obstacle]; directShot(b, obstacle, 2); tick(b, .03);
  assert.equal(obstacle.hp, 95);
  assert.equal(obstacle.stunUntil, undefined);
  assert.equal(target.hp, 100);
  assert.equal(b.kills, 0);
});

test('a killing burst rewards each victim once, and can still splash after direct target dies', () => {
  const targets = [enemy(), enemy(2.5)]; targets.forEach(t => t.hp = 1);
  const { b } = setup(2, targets); b.towers = []; const gold = b.gold;
  directShot(b, targets[0], 2); tick(b, .03);
  assert.equal(b.kills, 2); assert.equal(b.gold, gold + 14);
});

test('upgrade retains the next map direction, while already fired bubbles retain their old stats after removal', () => {
  const { b, tower, enemies } = setup();
  tick(b, .01); const shot = b.projectiles[0];
  assert.ok(upgrade(b, tower));
  assert.equal(tower.messageAngle, 90);
  assert.ok(clear(b, tower)); frames(b, .2);
  assert.equal(enemies[0].hp, 97);
  assert.equal(shot.message.stun, 1);
});

test('all three levels obey build, upgrade, full-level, refund and insufficient-money rules', () => {
  const b = newBattle(); b.gold = 74;
  assert.equal(place(b, 4, 3, weapon), false);
  b.gold = 75; assert.equal(place(b, 4, 3, weapon), true);
  const tower = b.towers[0]; assert.equal(b.gold,0); assert.equal(removalRefund(tower),37);
  assert.equal(upgrade(b,tower),false); b.gold=65;
  assert.equal(upgrade(b,tower),true); assert.equal(b.gold,0); assert.equal(removalRefund(tower),70);
  b.gold=90; assert.equal(upgrade(b,tower),true); assert.equal(removalRefund(tower),115);
  b.gold=999; assert.equal(upgrade(b,tower),false);
  assert.equal(clear(b,tower),true); assert.equal(b.tiles.get('4,3'),'free');
});

test('ready phase never emits, and a fresh battle has no old stun or projectiles', () => {
  const { b } = setup(); b.phase='ready'; frames(b, 1);
  assert.equal(b.projectiles.length,0);
  const fresh=newBattle(); assert.equal(fresh.projectiles.length,0); assert.equal(fresh.enemies.length,0);
});

test('loss and final-wave completion both discard in-flight message bubbles', () => {
  for (const ending of ['lost', 'clockout']) {
    const { b, enemies } = setup();
    tick(b, .01);
    assert.ok(b.projectiles.length > 0);
    b.towers = [];
    if (ending === 'lost') {
      b.lives = 1;
      enemies[0].distance = 1000;
    } else {
      b.enemies = [];
      b.wave = 2;
      b.waveSpawned = 32;
    }
    tick(b, .01);
    assert.equal(b.phase, ending);
    assert.equal(b.projectiles.length, 0);
    const hp = enemies[0].hp;
    tick(b, 1);
    assert.equal(enemies[0].hp, hp);
  }
});
