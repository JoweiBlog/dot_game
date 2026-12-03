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
  assert.equal(enemy.hp, hp - 1);
  assert.equal(enemy.hit, 0);
  assert.equal(enemy.reactionReadyAt, 0);
  tick(battle, .25);
  assert.equal(enemy.hp, hp - 1);
  tick(battle, .25);
  assert.equal(enemy.hp, hp - 2);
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
  assert.equal(enemy.hp, hp - 18 - 1);
  tick(battle, .49);
  assert.equal(enemy.hp, hp - 18 - 1);
  tick(battle, .01);
  assert.equal(enemy.hp, hp - 18 - 1 - 1);
});

test('coffee tiers share sensing and stain reach, with fixed damage and a 145-degree fan', () => {
  const { coffeeMachine } = weapons;
  const halfAngle = coffeeMachine.coffee.angle * Math.PI / 360;
  assert.equal(coffeeMachine.coffee.angle, 145);
  for (const [index, tier] of coffeeMachine.levels.entries()) {
    assert.equal(tier.damage, 1);
    assert.equal(tier.range, [2.8, 3.3, 3.8][index]);
    assert.equal(tier.radius, tier.range);
    assert.equal(tier.slow, [.30, .45, .60][index]);
    const stain = { x: 0, y: 0, dx: 1, dy: 0, halfAngleCos: Math.cos(halfAngle),
      radius: tier.radius, slow: tier.slow, expiresAt: 2 };
    const target = (angle, distance) => ({ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance });
    assert.equal(coffeeSlow([stain], target(halfAngle - .001, tier.range), 1), tier.slow);
    assert.equal(coffeeSlow([stain], target(halfAngle + .001, tier.range), 1), 0);
    assert.equal(coffeeSlow([stain], target(0, tier.range + .001), 1), 0);
  }
});
