// Fixed-input preview using the real damage, targeting, tower and presentation paths.
import { createDialogue } from '../battle/enemy-dialogue.js';
import { enemyStats, newBattle, place, selectPriorityTarget, upgrade, waves, weapons } from '../battle/battle.js';

export function createBlameShifterCase(mode = 'mixed', weaponId = 'stapler', level = 0) {
  const b = newBattle();
  const weapon = weapons[weaponId] ?? weapons.stapler;
  const deployed = place(b, 2, 1, weapon);
  if (!deployed) throw new Error('Invalid blame-shifter fixture deployment');
  if (mode === 'crossfire') place(b, 1, 1, weapons.stapler);
  for (let i = 0; i < Math.max(0, Math.min(2, level)); i++) upgrade(b, b.towers[0]);
  let sample = 0;
  b.blameRandom = () => [0, .99][sample++ % 2];
  b.phase = 'running'; b.wave = 1; b.nextSpawnAt = Infinity; b.nextBatchAt = Infinity;
  const specs = mode === 'alone' ? [['blame-shifter', 2]]
    : mode === 'edge' ? [['blame-shifter', 2], ['office-worker', 5]]
    : mode === 'outside' ? [['blame-shifter', 2], ['office-worker', 5.001]]
    : mode === 'cluster' ? [['blame-shifter', 2], ['blame-shifter', 3.1], ['blame-shifter', 3.8]]
    : [['blame-shifter', 2], ['office-worker', 3.1], ['office-worker', 3.8]];
  b.enemies = specs.map(([type, x], i) => {
    const stats = { ...enemyStats(type, waves[1]), speed: 0 };
    return { type, x, y: 2, route: 0, distance: x, remaining: 30 - x, spawnOrder: i,
      hp: stats.hp, stats, facing: 1, hit: 0, hitFeedback: null, reactionReadyAt: 0,
      paperSlowUntil: [0, 0, 0], speech: createDialogue(type, i, 0) };
  });
  selectPriorityTarget(b, b.enemies[0]);
  return b;
}
