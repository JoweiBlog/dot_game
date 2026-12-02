import assert from 'node:assert/strict';
import test from 'node:test';
import { newBattle, place, selectPriorityTarget, startWave, tick, upgrade, weapons } from '../assets/scripts/battle/battle.js';
import { levelTwo } from '../assets/scripts/config/level-two.js';

test('level two preserves the approved route and opens both blocked positions after aimed clearance', () => {
  assert.deepEqual(levelTwo.paths, [[[0, 2], [7, 2], [7, 6], [14, 6], [14, 3], [20, 3]]]);
  assert.equal([...levelTwo.createTiles().values()].filter(tile => tile === 'road').length, 28);
  for (const [x, y, towerX, towerY] of [[15, 6, 15, 5], [13, 3, 13, 4]]) {
    const battle = newBattle(levelTwo);
    assert.equal(battle.tiles.get('8,2'), 'free');
    assert.equal(place(battle, x, y, weapons.projector), false);
    assert.ok(place(battle, towerX, towerY, weapons.stapler));
    const obstacle = battle.tiles.get(`${x},${y}`);
    selectPriorityTarget(battle, obstacle);
    startWave(battle);
    for (let frame = 0; frame < 240 && obstacle.hp > 0; frame++) tick(battle, 1 / 60);
    assert.equal(obstacle.hp, 0);
    assert.ok(place(battle, x, y, weapons.projector));
  }
});

test('level two separates shifters and can be cleared with the opening budget', () => {
  const battle = newBattle(levelTwo);
  assert.ok(place(battle, 8, 2, weapons.projector));
  assert.ok(upgrade(battle, battle.towers[0]));
  assert.ok(place(battle, 9, 5, weapons.stapler));
  assert.equal(battle.gold, 5);

  startWave(battle);
  let previous;
  let shifters = 0;
  for (let frame = 0; frame < 60 * 240 && battle.phase === 'running'; frame++) {
    const spawned = battle.spawned;
    tick(battle, 1 / 60);
    if (battle.spawned === spawned) continue;
    const { type } = battle.enemies.at(-1);
    assert.ok(type === 'office-worker' || type === 'blame-shifter');
    if (type === 'blame-shifter') shifters++;
    if (previous?.wave === battle.wave) {
      const wave = levelTwo.waves[battle.wave];
      const gap = type === 'blame-shifter' || previous.type === 'blame-shifter'
        ? wave.spawnGapByType['blame-shifter'] : wave.spawnGap;
      assert.ok(battle.clock - previous.time >= gap - 1e-8);
    }
    previous = { type, wave: battle.wave, time: battle.clock };
  }
  assert.equal(shifters, 3);
  assert.equal(battle.phase, 'clockout');
  assert.equal(battle.kills, 25);
  assert.equal(battle.lives, 5);
});
