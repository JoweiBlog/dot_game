import assert from 'node:assert/strict';
import test from 'node:test';
import { newBattle, rules, startWave, tick } from '../assets/scripts/battle/battle.js';
import { paths } from '../assets/scripts/config/office-demo.js';

test('a three-enemy batch staggers arrivals and waits for the entrance to clear', t => {
  t.mock.method(Math, 'random', () => .99);
  const battle = newBattle();
  startWave(battle);
  tick(battle, rules.waveWarning);
  assert.equal(battle.wavePending, 2);
  assert.equal(battle.spawned, 1);
  const first = battle.enemies[0];
  const entrance = paths[first.route][0];
  const arrivals = [{ at: battle.clock, route: first.route }];

  for (let frame = 0; frame < 180 && battle.spawned < 3; frame++) {
    const before = battle.spawned;
    const clearance = Math.hypot(first.x - entrance[0], first.y - entrance[1]);
    tick(battle, 1 / 60);
    assert.ok(battle.spawned - before <= 1);
    if (battle.spawned === before) continue;
    const { route } = battle.enemies.at(-1);
    assert.ok(battle.clock - arrivals.at(-1).at + 1e-8 >= rules.spawnGap);
    if (route === first.route) assert.ok(clearance >= rules.entranceClearance);
    arrivals.push({ at: battle.clock, route });
  }

  assert.deepEqual(arrivals.map(({ route }) => route), [0, 1, 0]);
  assert.equal(battle.wavePending, 0);
});
