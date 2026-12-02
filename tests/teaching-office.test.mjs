import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clockOut, newBattle, place, removalRefund, rules, selectPriorityTarget, startWave, tick, upgrade, weapons } from '../assets/scripts/battle/battle.js';
import { key } from '../assets/scripts/config/level-one.js';
import { teachingOffice } from '../assets/scripts/config/teaching-office.js';

test('the teaching layout has one clear route and keeps the guided placement buildable', () => {
  const battle = newBattle(teachingOffice);
  assert.deepEqual(battle.level.paths, [[[0, 6], [20, 6]]]);
  for (let x = 0; x < 21; x++) assert.equal(battle.tiles.get(key(x, teachingOffice.roadRow)), 'road');
  assert.equal(battle.tiles.get(key(9, 5)), 'free');
  for (const [x, y] of teachingOffice.columns) assert.equal(battle.tiles.get(key(x, y)), 'protected');
});

for (const crossfire of [false, true]) {
  test(crossfire ? 'a third stapler can hit the shifter while the pan is airborne'
    : 'the two tutorial staplers can clear all three teaching waves', () => {
    const battle = newBattle(teachingOffice);
    assert.equal(battle.gold, 120);
    assert.ok(place(battle, 9, 5, weapons.stapler));
    assert.equal(battle.gold, 80);
    assert.ok(upgrade(battle, battle.towers[0]));
    assert.equal(battle.gold, 35);
    assert.equal(removalRefund(battle.towers[0]), 42);

    const { x, y } = teachingOffice.tutorial.obstacle;
    const plant = battle.tiles.get(key(x, y));
    assert.equal(plant.hp, 24);
    startWave(battle);
    battle.nextSpawnAt = battle.nextBatchAt = Infinity;
    assert.ok(selectPriorityTarget(battle, plant));
    for (let frame = 0; frame < 120 && battle.tiles.get(key(x, y)) !== 'free'; frame++) tick(battle, 1 / 60);
    assert.equal(battle.tiles.get(key(x, y)), 'free');
    assert.equal(battle.spawned, 0);
    assert.equal(battle.gold, 35);
    battle.gold += teachingOffice.tutorial.grant;
    assert.ok(place(battle, x, y, weapons.stapler));
    assert.equal(battle.gold, 0);
    battle.waveStartedAt = battle.clock;
    battle.nextSpawnAt = battle.nextBatchAt = battle.clock + rules.waveWarning;

    const originalRandom = Math.random;
    Math.random = () => 0.99;
    const shifters = [];
    const seen = new Set();
    let placedCrossfire = false;
    let waveTwoContact = false;
    let waveTwoAirborneHit = false;
    try {
      for (let frame = 0; frame < 60 * 240 && battle.phase === 'running'; frame++) {
        const inFlight = battle.blamePans.map(pan => ({ owner: pan.owner, hp: pan.owner.hp }));
        tick(battle, 1 / 60);
        for (const enemy of battle.enemies) {
          if (enemy.type !== 'blame-shifter' || seen.has(enemy.spawnOrder)) continue;
          seen.add(enemy.spawnOrder);
          shifters.push([battle.wave, battle.waveSpawned, enemy.stats.hp]);
        }
        if (crossfire && !placedCrossfire && battle.wave === 0 && battle.nextWaveAt !== null) {
          assert.ok(place(battle, 8, 7, weapons.stapler));
          placedCrossfire = true;
        }
        if (battle.wave !== 1) continue;
        waveTwoContact ||= battle.effects.some(effect => effect.type === 'blame-contact');
        waveTwoAirborneHit ||= inFlight.some(({ owner, hp }) =>
          owner.hp < hp && battle.blamePans.some(pan => pan.owner === owner));
      }
    } finally {
      Math.random = originalRandom;
    }

    assert.deepEqual(shifters, [[1, 3, 128], [2, 3, 135], [2, 7, 135]]);
    assert.ok(waveTwoContact, 'the second-wave pan should reach a teammate');
    if (crossfire) assert.ok(waveTwoAirborneHit, 'the sender should take damage while a pan is airborne');
    assert.equal(battle.phase, 'clockout');
    assert.equal(battle.spawned, 21);
    assert.equal(battle.lives, 5);
    assert.equal(battle.kills, 21);
    clockOut(battle);
    assert.equal(battle.phase, 'won');
  });
}
