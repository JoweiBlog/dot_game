import { enemyStats, newBattle, place, upgrade, waves, weapons } from '../battle/battle.js';
import { createDialogue } from '../battle/enemy-dialogue.js';

export function createProgressChaserCase(mode = 'showcase', level = 0) {
  const battle = newBattle();
  const stats = enemyStats('progress-chaser', waves[0]);
  const placements = {
    stun: [[3, 3, weapons.messageStorm]],
    slow: [[4, 3, weapons.shredder], [8, 1, weapons.coffeeMachine]],
    impact: [[3, 3, weapons.stampCannon]],
  };
  for (const [x, y, weapon] of placements[mode] ?? []) {
    if (!place(battle, x, y, weapon)) throw new Error('Invalid progress-chaser fixture deployment');
    for (let tier = 0; tier < level; tier++) upgrade(battle, battle.towers.at(-1));
  }
  const distance = mode === 'stun' ? 1.2 : mode === 'impact' ? .2 : .35;
  battle.phase = 'running';
  battle.nextSpawnAt = Infinity;
  battle.enemies = [{
    type: 'progress-chaser', route: 0, x: distance, y: 2, distance, remaining: 25 - distance,
    spawnOrder: 0, hp: stats.hp, stats, facing: 1, hit: 0, hitFeedback: null,
    reactionReadyAt: 0, paperSlowUntil: [0, 0, 0], speech: createDialogue('progress-chaser', 0, 0),
  }];
  return battle;
}
