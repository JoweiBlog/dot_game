import assert from 'node:assert/strict';
import test from 'node:test';
import { newBattle, rules, startWave, tick, weapons } from '../assets/scripts/battle/battle.js';

test('same-frame hits pick the strongest reaction, then protect for one second after it ends', () => {
  const battle = newBattle();
  startWave(battle);
  tick(battle, rules.waveWarning);
  const enemy = battle.enemies[0];
  const { stampCannon, stapler } = weapons;
  const strike = (weapon, damage) => {
    battle.stampShells.push({
      x: enemy.x, y: enemy.y, radius: 2, level: 0, left: .01,
      damage, weapon: { ...weapon, stamp: stampCannon.stamp }, hitFeedback: weapon.hitFeedback,
    });
  };

  const hp = enemy.hp;
  strike(stampCannon, 10);
  strike(stapler, 1);
  tick(battle, .01);
  assert.equal(enemy.hp, hp - 11);
  assert.equal(enemy.hitFeedback, stampCannon.hitFeedback);
  assert.equal(enemy.reactionReadyAt, battle.clock + enemy.hit + rules.hitReactionProtection);
  const readyAt = enemy.reactionReadyAt;

  tick(battle, 1);
  assert.equal(enemy.hit, 0);
  strike(stapler, 1);
  tick(battle, .01);
  assert.equal(enemy.hp, hp - 12);
  assert.equal(enemy.hit, 0);
  assert.equal(enemy.reactionReadyAt, readyAt);

  strike(stapler, 1);
  tick(battle, .20);
  assert.equal(enemy.hp, hp - 13);
  assert.equal(enemy.hitFeedback, stapler.hitFeedback);
  assert.equal(enemy.hit, stapler.hitFeedback.reactionDuration);
});
