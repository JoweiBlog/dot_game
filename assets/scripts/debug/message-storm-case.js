// Deterministic browser fixture. Called only from a DEV-gated preview URL.
import { newBattle, place, upgrade, weapons } from '../battle/battle.js';
import { createDialogue } from '../battle/enemy-dialogue.js';

export function createMessageStormCase(level = 0, type = 'office-worker') {
  const battle = newBattle();
  // Keep the normal map and legal deployment, clearing one furniture footprint.
  const obstacle = battle.tiles.get('2,3');
  if (obstacle?.kind === 'obstacle') {
    for (const cell of obstacle.cells) battle.tiles.set(cell, 'free');
    battle.obstacles = battle.obstacles.filter(item => item !== obstacle);
  }
  place(battle, 2, 3, weapons.messageStorm);
  const tower = battle.towers[0];
  for (let tier = 0; tier < level; tier++) upgrade(battle, tower);
  battle.phase = 'running';
  battle.waveStartedAt = Infinity;
  // Three known targets on the actual first route, at rest to isolate timing and splash.
  battle.enemies = [2, 2.5, 3.6].map((x, index) => ({
    type, route: 0, x, y: 2, distance: x, remaining: 30 - x,
    hp: 100, stats: { hp: 100, speed: 0, reward: 7 }, facing: 1,
    hit: 0, hitFeedback: null, reactionReadyAt: 0, paperSlowUntil: [0, 0, 0],
    speech: { ...createDialogue(type, index, 0), lines: [] },
  }));
  return battle;
}
