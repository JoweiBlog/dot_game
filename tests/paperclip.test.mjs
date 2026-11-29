import assert from 'node:assert/strict';
import test from 'node:test';
import { newBattle, tick, weapons, selectPriorityTarget, upgrade, clear } from '../assets/scripts/battle/battle.js';

import { createDialogue } from '../assets/scripts/battle/enemy-dialogue.js';

const weapon = weapons.paperclip;
function setup(xs, level = 0) {
  const b = newBattle();
  b.phase = 'running';
  b.waveStartedAt = 100; // No spawning during these isolated combat scenarios.
  b.obstacles = [];
  b.enemies = xs.map(x => ({
    type: 'office-worker', x, y: 2, route: 0, distance: x, remaining: 30 - x,
    hp: 100, stats: { hp: 100, speed: 0, reward: 1 }, facing: 1,
    hit: 0, reactionReadyAt: 0, paperSlowUntil: [0, 0, 0],
    speech: createDialogue('office-worker', 0, 0),
  }));
  const tower = { type: 'tower', x: 2, y: 1, w: 1, h: 1, weapon, level,
    fire: 0, flash: 0, cooldown: 0, aimX: 1, aimY: 0, cells: ['2,1'] };
  b.tiles.set('2,1', tower);
  b.towers = [tower];
  selectPriorityTarget(b, b.enemies[0]);
  return { b, tower, enemies: [...b.enemies] };
}
const arcs = b => b.effects.filter(e => e.type === 'paperclip-arc');

test('first hit is immediate; each hop picks the nearest unused enemy and decays damage', () => {
  const { b, enemies } = setup([2, 3.2, 2.6, 3.5]);
  tick(b, .01);
  assert.deepEqual(enemies.map(e => e.hp), [84, 100, 100, 100]);
  tick(b, .059);
  assert.equal(enemies[2].hp, 100);
  tick(b, .001);
  assert.equal(enemies[2].hp, 88);
  tick(b, .06);
  assert.deepEqual(enemies.map(e => e.hp), [84, 91, 88, 100]);
  assert.equal(b.paperclipChains.length, 0);
  assert.equal(arcs(b).length, 3);
});

test('bounce radius is centered on the last impact and can extend outside tower range', () => {
  const { b, enemies } = setup([4.5, 5.8, 7.1]);
  tick(b, .01);
  tick(b, .12);
  assert.deepEqual(enemies.map(e => e.hp), [84, 88, 91]);
});

for (const [level, radius, hits] of [[0, 1.35, 3], [1, 1.6, 4], [2, 1.85, 5]]) {
  test(`V${level + 1} respects its own bounce radius and ends across a gap`, () => {
    for (const gap of [-.001, .001]) {
      const { b, enemies } = setup([2, 2 + radius + gap], level);
      tick(b, .01);
      tick(b, .3);
      assert.equal(enemies[1].hp < 100, gap < 0);
      assert.equal(b.paperclipChains.length, 0);
    }
  });
  test(`V${level + 1} hits at most ${hits} distinct enemies`, () => {
    const { b, enemies } = setup([2, 2.1, 2.2, 2.3, 2.4, 2.5], level);
    tick(b, .01);
    tick(b, .3);
    assert.equal(enemies.filter(e => e.hp < 100).length, hits);
    assert.equal(b.paperclipChains.length, 0);
  });
}

test('next target is chosen at hop time; dead targets and distant priority targets are skipped', () => {
  const { b, enemies } = setup([2, 2.3, 2.8, 6]);
  tick(b, .01);
  enemies[1].hp = 0;
  selectPriorityTarget(b, enemies[3]);
  tick(b, .06);
  assert.equal(enemies[2].hp, 88);
  assert.equal(enemies[3].hp, 100);
  tick(b, .06);
  assert.equal(b.paperclipChains.length, 0);
});

test('killing the first target still chains, with one reward per killed enemy', () => {
  const { b, enemies } = setup([2, 2.4, 2.8]);
  enemies.forEach(e => e.hp = 1);
  const gold = b.gold;
  tick(b, .01);
  tick(b, .12);
  assert.equal(b.kills, 3);
  assert.equal(b.gold, gold + 3);
});

test('an isolated enemy is never hit repeatedly by the same chain', () => {
  const { b, enemies } = setup([2], 2);
  tick(b, .01);
  tick(b, .3);
  assert.equal(enemies[0].hp, 73);
  assert.equal(b.paperclipChains.length, 0);
});

test('each trail keeps fixed endpoints and an independent hold and fade lifetime', () => {
  const { b } = setup([2, 2.5, 3]);
  tick(b, .01);
  const first = arcs(b)[0];
  const endpoints = [first.x, first.y, first.toX, first.toY];
  tick(b, .06);
  const second = arcs(b)[1];
  assert.ok(first.left < first.total);
  assert.equal(second.left, second.total);
  assert.ok(second.hold > first.hold);
  tick(b, .06);
  assert.deepEqual([first.x, first.y, first.toX, first.toY], endpoints);
  assert.ok(arcs(b)[2].left > second.left);
  tick(b, .25);
  assert.ok(!arcs(b).includes(first));
  assert.ok(arcs(b).includes(second));
  tick(b, .3);
  assert.equal(arcs(b).length, 0);
});

test('upgrading and removing the launcher do not change an already fired chain', () => {
  const { b, tower, enemies } = setup([2, 2.3, 2.6, 2.9]);
  tick(b, .01);
  assert.ok(upgrade(b, tower));
  assert.ok(clear(b, tower));
  tick(b, .18);
  assert.deepEqual(enemies.map(e => e.hp), [84, 88, 91, 100]);
});

test('selected obstacles receive only a direct hit and cannot relay a chain', () => {
  const { b, enemies } = setup([2.3]);
  const obstacle = { kind: 'obstacle', x: 2, y: 2, w: 1, h: 1, hp: 100, cells: [] };
  b.obstacles = [obstacle];
  selectPriorityTarget(b, obstacle);
  tick(b, .01);
  tick(b, .2);
  assert.equal(obstacle.hp, 84);
  assert.equal(enemies[0].hp, 100);
  assert.equal(b.paperclipChains.length, 0);
});

test('a moving neighbor is evaluated at hop time rather than when the launcher fires', () => {
  const { b, enemies } = setup([2, 3.36]);
  tick(b, .01);
  enemies[1].distance = 3.34; // Moves into the 1.35-cell bounce circle before the hop.
  tick(b, .06);
  assert.equal(enemies[1].hp, 88);
});

test('battle loss clears pending jumps before any later damage can happen', () => {
  const { b, enemies } = setup([2, 2.4, 2.8]);
  tick(b, .01);
  b.lives = 0;
  tick(b, .01);
  assert.equal(b.phase, 'lost');
  assert.equal(b.paperclipChains.length, 0);
  tick(b, 1);
  assert.equal(enemies[1].hp, 100);
});
