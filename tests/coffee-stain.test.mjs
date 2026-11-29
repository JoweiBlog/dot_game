import assert from 'node:assert/strict';
import test from 'node:test';
import { coffeeSlow, newBattle, rules, startWave, tick, weapons } from '../assets/scripts/battle/battle.js';

function battleWithStains(highTierAge) {
  const battle = newBattle();
  startWave(battle);
  tick(battle, rules.waveWarning);
  const enemy = battle.enemies[0];
  const { coffeeMachine } = weapons;
  for (const level of [0, 2]) {
    const tier = coffeeMachine.levels[level];
    battle.coffeeStains.push({
      x: enemy.x - .5, y: enemy.y, dx: 1, dy: 0, halfAngleCos: .3,
      radius: tier.radius, slow: tier.slow, damage: tier.damage, level,
      weapon: coffeeMachine, hitFeedback: coffeeMachine.hitFeedback,
      interval: .5, createdAt: battle.clock - (level === 2 ? highTierAge : .5), expiresAt: battle.clock + 1,
    });
  }
  return { battle, enemy };
}

test('overlapping mature coffee stains slow an enemy and deal one low damage tick', () => {
  const { battle, enemy } = battleWithStains(.5);
  const hp = enemy.hp;
  const distance = enemy.distance;
  tick(battle, .01);
  assert.equal(coffeeSlow(battle.coffeeStains, enemy, battle.clock), .6);
  assert.ok(Math.abs(enemy.distance - distance - enemy.stats.speed * .4 * .01) < 1e-8);
  assert.equal(enemy.hp, hp - 4);
  assert.equal(enemy.hit, 0);
  assert.equal(enemy.reactionReadyAt, 0);
  tick(battle, .25);
  assert.equal(enemy.hp, hp - 4);
  tick(battle, .25);
  assert.equal(enemy.hp, hp - 8);
});

test('a fresh stronger stain slows immediately, while coffee and another weapon deal damage separately', () => {
  const { battle, enemy } = battleWithStains(.01);
  const hp = enemy.hp;
  const { stampCannon } = weapons;
  battle.stampShells.push({
    x: enemy.x, y: enemy.y, radius: 1, level: 0, left: .01,
    damage: 18, weapon: stampCannon, hitFeedback: stampCannon.hitFeedback,
  });

  tick(battle, .01);
  assert.equal(coffeeSlow(battle.coffeeStains, enemy, battle.clock), .6);
  assert.equal(enemy.hp, hp - 18 - 2);
  tick(battle, .49);
  assert.equal(enemy.hp, hp - 18 - 2);
  tick(battle, .01);
  assert.equal(enemy.hp, hp - 18 - 2 - 4);
});
