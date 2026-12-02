import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clockOut, newBattle, place, removalRefund, startWave, tick, upgrade, weapons } from '../assets/scripts/battle/battle.js';
import { key, obstacleHealth } from '../assets/scripts/config/level-shared.js';
import { levelOne } from '../assets/scripts/config/level-one.js';

test('the first level has one clear route and keeps the central placements buildable', () => {
  const battle = newBattle(levelOne);
  assert.deepEqual(battle.level.paths, [[[0, 4], [20, 4]]]);
  for (let x = 0; x < levelOne.grid.cols; x++) assert.equal(battle.tiles.get(key(x, levelOne.roadRow)), 'road');
  assert.equal(battle.tiles.size, 21 * 9);
  assert.equal(battle.tiles.get(key(9, 3)), 'free');
  assert.equal(battle.obstacles.length, 30);
  assert.equal([...battle.tiles.values()].filter(tile => tile === 'free').length, 98);
  assert.equal(battle.tiles.get(key(10, 5)), 'free');
  assert.deepEqual(battle.obstacles.filter(tile => tile.type === 'desk-double').map(tile => [tile.x, tile.y, tile.w, tile.h]),
    [[4, 1, 3, 2], [12, 1, 3, 2], [12, 6, 3, 2]]);
  const roadside = [levelOne.roadRow - 1, levelOne.roadRow + 1];
  for (const row of roadside) {
    const planted = Array.from({ length: levelOne.grid.cols }, (_, col) => battle.tiles.get(key(col, row)));
    const plants = planted.flatMap((tile, col) => col > 0 && col < levelOne.grid.cols - 1 && tile?.kind === 'obstacle' ? [col] : []);
    assert.equal(plants.length, row < levelOne.roadRow ? 3 : 2);
    for (const col of plants) {
      assert.equal(planted[col].type, 'plant-single');
      assert.equal(planted[col].cells.length, 1);
      assert.notEqual(planted[col + 1]?.kind, 'obstacle');
    }
  }
  for (const obstacle of battle.obstacles) assert.equal(obstacle.hp, obstacleHealth[obstacle.type]);
});

for (const crossfire of [false, true]) {
  test(crossfire ? 'a second stapler can hit the shifter while the pan is airborne'
    : 'one upgraded stapler can clear all three waves of the first level', () => {
    const battle = newBattle(levelOne);
    assert.equal(battle.gold, 120);
    assert.ok(place(battle, 9, 3, weapons.stapler));
    assert.equal(battle.gold, 80);
    assert.ok(upgrade(battle, battle.towers[0]));
    assert.equal(battle.gold, 35);
    assert.equal(removalRefund(battle.towers[0]), 42);

    startWave(battle);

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
          assert.ok(place(battle, 10, 5, weapons.stapler));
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
    if (crossfire) assert.ok(waveTwoContact, 'the second-wave pan should reach a teammate');
    if (crossfire) assert.ok(waveTwoAirborneHit, 'the sender should take damage while a pan is airborne');
    assert.equal(battle.phase, 'clockout');
    assert.equal(battle.spawned, 21);
    assert.equal(battle.lives, crossfire ? 5 : 2);
    assert.equal(battle.kills, crossfire ? 21 : 18);
    clockOut(battle);
    assert.equal(battle.phase, 'won');
  });
}

test('the outer columns fill with single plants and the inner bottom row accepts buildings', () => {
  const battle = newBattle(levelOne);
  for (const [x, y] of [[1, 5], [19, 8], [10, 8]]) {
    assert.equal(battle.tiles.get(key(x, y)), 'free');
    assert.ok(place(battle, x, y, weapons.stapler));
  }
  assert.equal(battle.gold, 0);
  for (const [x, protectedRows] of [[0, [3]], [20, [3, 5]]]) {
    for (let y = 0; y < levelOne.grid.rows; y++) {
      const id = key(x, y);
      const tile = battle.tiles.get(id);
      if (y === levelOne.roadRow) assert.equal(tile, 'road');
      else if (protectedRows.includes(y)) assert.equal(tile, 'protected');
      else {
        assert.equal(tile.type, 'plant-single');
        assert.deepEqual(tile.cells, [id]);
        assert.equal(tile.hp, obstacleHealth['plant-single']);
      }
    }
  }
  assert.equal(battle.tiles.get(key(10, 9)), undefined);
});
