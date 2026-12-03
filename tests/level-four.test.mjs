import assert from 'node:assert/strict';
import test from 'node:test';
import { canPlace, newBattle, place, startWave, tick, weapons } from '../assets/scripts/battle/battle.js';
import { levelOne } from '../assets/scripts/config/level-one.js';
import { levelFour } from '../assets/scripts/config/level-four.js';
import { key } from '../assets/scripts/config/level-shared.js';

test('level four has six continuous turns and a plant blocking its middle coffee placement', () => {
  const battle = newBattle(levelFour);
  assert.equal(levelFour.grid, levelOne.grid);
  assert.equal(levelFour.paths[0].length - 2, 6);
  assert.deepEqual(levelFour.routeTotals, [30]);
  assert.equal([...battle.tiles.values()].filter(tile => tile === 'road').length, 31);
  assert.equal(battle.tiles.get(key(8, 4)).type, 'plant-single');
  assert.equal(canPlace(battle, 8, 4, weapons.coffeeMachine), false);
});

test('level four can be cleared with the starting budget and two coffee corners', () => {
  const battle = newBattle(levelFour);
  assert.equal(battle.gold, 200);
  for (const [x, y, weapon] of [[6, 3, weapons.coffeeMachine], [15, 5, weapons.coffeeMachine],
    [6, 2, weapons.projector], [16, 5, weapons.stapler]]) {
    assert.ok(place(battle, x, y, weapon));
  }
  assert.equal(battle.gold, 0);
  startWave(battle);
  for (let i = 0; i < 18_000 && battle.phase === 'running'; i++) tick(battle, 1 / 60);
  assert.equal(battle.phase, 'clockout');
  assert.equal(battle.kills, 27);
  assert.equal(battle.escaped, 0);
});
