import assert from 'node:assert/strict';
import test from 'node:test';
import { newBattle, place, rules, selectPriorityTarget, startWave, tick, upgrade, weapons } from '../assets/scripts/battle/battle.js';
import { levelOne } from '../assets/scripts/config/level-one.js';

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

for (const [level, damage] of [12, 18, 27].entries()) {
  for (const targetType of ['office-worker', 'blame-shifter', 'meeting-caller', 'progress-chaser', 'plant-single']) {
    test(`ST-FX: stapler V${level + 1} keeps its launch and impact on ${targetType}`, () => {
      const obstacleCase = targetType === 'plant-single';
      const battle = newBattle({
        ...levelOne,
        gold: 200,
        waves: [{ ...levelOne.waves[0], count: 1, hp: 100, speed: 0, roster: { 0: targetType } }],
      });
      assert.ok(place(battle, obstacleCase ? 9 : 1, 3, weapons.stapler));
      for (let i = 0; i < level; i++) assert.ok(upgrade(battle, battle.towers[0]));
      startWave(battle);
      if (obstacleCase) battle.nextSpawnAt = Infinity;
      tick(battle, rules.waveWarning);
      const target = obstacleCase ? battle.tiles.get('7,3') : battle.enemies[0];
      selectPriorityTarget(battle, target);
      const hp = target.hp;
      for (let i = 0; i < 120 && !battle.projectiles.length; i++) tick(battle, 1 / 60);
      const [shot] = battle.projectiles;
      const muzzle = battle.effects.find(effect => effect.type === 'staple-muzzle');
      assert.equal(shot.stapleLevel, level);
      assert.equal(shot.damage, damage);
      assert.deepEqual([muzzle.x, muzzle.y, muzzle.stapleLevel], [shot.fromX, shot.fromY, level]);
      for (let i = 0; i < 120 && target.hp === hp; i++) tick(battle, 1 / 60);
      const impact = battle.effects.find(effect => effect.type === 'impact');
      assert.equal(impact.stapleLevel, level);
      assert.equal(target.hp, Math.max(0, hp - damage));
      assert.ok(!battle.projectiles.includes(shot));
    });
  }
}
