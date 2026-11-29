import assert from 'node:assert/strict';
import test from 'node:test';
import { newBattle, selectPriorityTarget, tick, weapons } from '../assets/scripts/battle/battle.js';

for (const weapon of Object.values(weapons)) {
  test(`${weapon.name} ${weapon.message ? 'does not trigger on furniture alone' : 'locks a selected obstacle when its footprint reaches the range'}`, () => {
    const { range } = weapon.levels[0];
    for (const gap of [-.01, .01]) {
      const battle = newBattle();
      battle.phase = 'running';
      battle.waveStartedAt = 100; // Keep enemies out of this scenario.
      battle.towers = [{ x: 2, y: 2, w: 1, h: 1, weapon, level: 0, fire: 0, flash: 0, cooldown: 0 }];
      const obstacle = {
        kind: 'obstacle', x: 2 + range + .5 + gap, y: 2, w: 2, h: 2, hp: 100, cells: [],
      };
      battle.obstacles = [obstacle];

      assert.ok(selectPriorityTarget(battle, obstacle));
      for (let frame = 0; frame < 100; frame++) tick(battle, .01);

      assert.equal(obstacle.hp < 100, !weapon.message && gap < 0, `gap from circle to footprint: ${gap}`);
    }
  });
}
