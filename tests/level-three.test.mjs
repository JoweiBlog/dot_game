import assert from 'node:assert/strict';
import test from 'node:test';
import { newBattle, place, startWave, tick, upgrade, weapons } from '../assets/scripts/battle/battle.js';
import { levelThree } from '../assets/scripts/config/level-three.js';

test('stage three teaches the chaser and is clearable on the opening budget', () => {
  const battle = newBattle(levelThree);
  assert.equal([...battle.tiles.values()].filter(tile => tile === 'road').length, 36);
  assert.equal(battle.tiles.get('12,5').type, 'plant-single');
  assert.ok(place(battle, 12, 2, weapons.projector));
  assert.ok(upgrade(battle, battle.towers[0]));
  assert.ok(place(battle, 8, 6, weapons.stapler));
  assert.equal(battle.gold, 5);

  const firstWave = [];
  startWave(battle);
  for (let frame = 0; frame < 60 * 300 && battle.phase === 'running'; frame++) {
    const spawned = battle.spawned;
    tick(battle, 1 / 60);
    if (battle.spawned > spawned && battle.wave === 0) firstWave.push(battle.enemies.at(-1).type);
  }

  assert.deepEqual(firstWave, ['office-worker', 'office-worker', 'office-worker',
    'progress-chaser', 'office-worker', 'office-worker']);
  assert.equal(battle.phase, 'clockout');
  assert.equal(battle.kills, 26);
  assert.equal(battle.lives, 5);
});
