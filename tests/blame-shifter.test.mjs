import assert from 'node:assert/strict';
import test from 'node:test';
import { blameRules, enemyStats, hitEnemy, newBattle, selectPriorityTarget, startWave, tick, waves, weapons } from '../assets/scripts/battle/battle.js';
import { createDialogue } from '../assets/scripts/battle/enemy-dialogue.js';

function enemy(x = 2, type = 'blame-shifter', order = 0) {
  return { type, route: 0, x, y: 2, distance: x, remaining: 30 - x, spawnOrder: order,
    hp: 173, stats: { hp: 173, speed: 0, reward: 22 }, facing: 1,
    hit: 0, hitFeedback: null, reactionReadyAt: 0, paperSlowUntil: [0, 0, 0],
    speech: createDialogue(type, order, 0) };
}
function setup(companion = true) {
  const b = newBattle(); b.phase = 'running'; b.blameRandom = () => 0;
  const a = enemy(), c = enemy(2.8, 'office-worker', 1); c.hp = c.stats.hp = 115;
  b.enemies = companion ? [a, c] : [a]; return { b, a, c };
}
function hit(b, target, damage = 12, reactions = new Map()) {
  hitEnemy(b, target, { weapon: weapons.stapler, damage, hitFeedback: weapons.stapler.hitFeedback }, target.x, target.y, reactions);
}
function frames(b, seconds) {
  for (let t = 0; t < seconds - 1e-8; t += 1 / 60) tick(b, Math.min(1 / 60, seconds - t));
}

test('birth stats and level-one 4/6/8 roster remain unchanged', () => {
  assert.deepEqual(waves.map(w => enemyStats('blame-shifter', w).hp), [143, 173, 218]);
  waves.forEach((w, i) => {
    assert.equal(enemyStats('office-worker', w), w);
    assert.equal(enemyStats('blame-shifter', w).speed, w.speed);
    assert.equal(Object.values(w.roster).filter(t => t === 'blame-shifter').length, [4, 6, 8][i]);
    assert.ok(Object.keys(w.roster).every(index => Number(index) < w.count));
  });
  assert.deepEqual(waves.map(w => w.count), [16, 24, 32]);
  const b = newBattle(); startWave(b); b.wave = 1; b.waveSpawned = 2; b.wavePending = 1; b.nextSpawnAt = 0;
  tick(b, .01); const a = b.enemies[0];
  assert.equal(a.type, 'blame-shifter'); assert.equal(a.hp, 173); assert.equal(a.stats.reward, 22);
  b.wave = 2; tick(b, .01); assert.equal(a.stats.hp, 173);
});

test('first hit launches now, contact later deals damage and removes the pot without a return', () => {
  const { b, a, c } = setup(); hit(b, a);
  assert.deepEqual([a.hp, c.hp], [173, 115]); assert.equal(b.blamePans.length, 1);
  const pan = b.blamePans[0]; assert.equal(a.blamePan, pan); assert.equal(pan.attack.damage, 12);
  tick(b, .2); assert.equal(c.hp, 115); assert.equal(a.blamePan, pan); assert.ok(pan.x > 2 && pan.x < c.x);
  tick(b, .14); assert.deepEqual([a.hp, c.hp], [173, 103]);
  assert.equal(b.blamePans.length, 0); assert.equal(a.blamePan, null); assert.equal(a.blame, null);
  assert.ok(b.effects.some(e => e.type === 'blame-contact'));
  assert.equal(a.blameReadyAt, 2);
  tick(b, 1.659);
  hit(b, a, 1); assert.equal(a.hp, 172); assert.equal(b.blamePans.length, 0);
  tick(b, .001);
  hit(b, a, 27); assert.equal(b.blamePans.length, 1); assert.equal(c.hp, 103);
  tick(b, .34); assert.equal(c.hp, 76); assert.equal(b.blamePans.length, 0);
});

test('same-frame and cross-frame hits during flight hurt the sender, never enqueue or merge', () => {
  const { b, a, c } = setup(); let samples = 0; b.blameRandom = () => { samples++; return 0; };
  hit(b, a, 12); hit(b, a, 27); tick(b, .02); const reactions = new Map(); hit(b, a, 4, reactions);
  assert.deepEqual([a.hp, c.hp], [142, 115]); assert.equal(samples, 1);
  assert.equal(b.blamePans.length, 1); assert.equal(b.blamePans[0].attack.damage, 12);
  assert.ok(a.blamePan); assert.equal(a.blame.startedAt, 0); assert.ok(reactions.has(a));
  tick(b, .32); assert.equal(c.hp, 103); assert.equal(a.hp, 142); assert.equal(a.blamePan, null);
  hit(b, a, 1); assert.equal(samples, 1); assert.equal(a.hp, 141); assert.equal(b.blamePans.length, 0);
});

for (const damage of [0, -1]) test(`nonpositive damage ${damage} does not sample, launch, or damage`, () => {
  const { b, a, c } = setup(); b.blameRandom = () => { throw new Error('must not sample'); };
  hit(b, a, damage); assert.deepEqual([a.hp, c.hp], [173, 115]); assert.equal(b.blamePans.length, 0);
});

for (const gap of [-.001, 0, .001]) test(`3-cell launch boundary ${gap}`, () => {
  const { b, a, c } = setup(); c.x = c.distance = a.x + 3 + gap; hit(b, a, 27);
  assert.equal(b.blamePans.length, gap <= 0 ? 1 : 0);
  assert.equal(a.hp, gap <= 0 ? 173 : 146); assert.equal(c.hp, 115);
  tick(b, 1.81); assert.equal(c.hp, gap <= 0 ? 88 : 115);
});

test('uniform sample intervals select all distances, not only the nearest teammate', () => {
  for (const value of [0, .24999, .25, .49999, .5, .74999, .75, .99999]) {
    const { b, a } = setup(false);
    const candidates = [.25, .75, 1.5, 3].map((dx, i) => enemy(a.x + dx, 'office-worker', i + 1));
    b.enemies.push(...candidates); b.blameRandom = () => value; hit(b, a, 27);
    assert.equal(b.blamePans[0].target, candidates[Math.floor(value * 4)]);
    candidates.forEach(c => assert.equal(c.hp, 173));
  }
});

test('after cooldown a new hit samples again and can choose a different farther teammate', () => {
  const { b, a, c } = setup(); const d = enemy(4.7, 'office-worker', 2); d.hp = 115; b.enemies.push(d);
  const sequence = [0, .99]; b.blameRandom = () => sequence.shift();
  hit(b, a, 12); tick(b, .34); tick(b, 1.66); hit(b, a, 27);
  assert.equal(b.blamePans[0].target, d); assert.deepEqual([a.hp, c.hp, d.hp], [173, 103, 115]);
  tick(b, 1.61); assert.deepEqual([a.hp, c.hp, d.hp], [173, 103, 88]);
});

test('cross-route allies can receive, furniture and self cannot', () => {
  const { b, a, c } = setup(); c.route = 1; c.y = 4.9; c.x = 2; hit(b, a, 27);
  assert.equal(b.blamePans[0].target, c);
  const isolated = setup(false); const hp = isolated.b.obstacles[0].hp; hit(isolated.b, isolated.a, 27);
  assert.equal(isolated.a.hp, 146); assert.equal(isolated.b.obstacles[0].hp, hp);
});

for (const invalid of ['dead', 'escaped', 'far']) test(`launch excludes ${invalid} teammates`, () => {
  const { b, a, c } = setup();
  if (invalid === 'dead') c.hp = 0;
  if (invalid === 'escaped') c.remaining = 0;
  if (invalid === 'far') c.x = 10;
  hit(b, a, 27); assert.equal(a.hp, 146); assert.equal(b.blamePans.length, 0);
});

for (const invalid of ['dead', 'escaped', 'removed']) test(`in-flight ${invalid} target cancels without damage, reselecting, or refund`, () => {
  const { b, a, c } = setup(); hit(b, a, 27); const hp = c.hp;
  if (invalid === 'dead') c.hp = 0;
  if (invalid === 'escaped') c.distance = 999;
  if (invalid === 'removed') b.enemies = [a];
  const d = enemy(3, 'office-worker', 2); b.enemies.push(d); tick(b, .01);
  assert.equal(b.blamePans.length, 0); assert.equal(a.blamePan, null); assert.equal(a.hp, 173);
  assert.equal(c.hp, invalid === 'dead' ? 0 : hp); assert.equal(d.hp, 173);
  hit(b, a, 1); assert.equal(a.hp, 172); assert.equal(b.blamePans.length, 0);
  tick(b, 1.99);
  hit(b, a, 1); assert.equal(b.blamePans[0].target, d);
});

test('homing catches a moving target after it leaves the launch circle', () => {
  const { b, a, c } = setup(); c.x = c.distance = 5; c.stats.speed = .75; hit(b, a, 27);
  frames(b, .3); assert.ok(c.x > 5); assert.equal(c.hp, 115); assert.equal(b.blamePans.length, 1);
  frames(b, 1.71); assert.equal(b.blamePans.length, 1);
  hit(b, a, 1); assert.equal(b.blamePans.length, 1); assert.equal(a.hp, 172);
  frames(b, 1.64); assert.equal(c.hp, 88); assert.equal(b.blamePans.length, 0);
});

test('large steps sweep contact and never apply a second hit', () => {
  const { b, a, c } = setup(); hit(b, a, 27); tick(b, .8);
  assert.equal(c.hp, 88); assert.equal(b.blamePans.length, 0); tick(b, .1); assert.equal(c.hp, 88);
});

test('timeout cancels an unreachable target and releases the sender without hurting either', () => {
  const { b, a, c } = setup(); hit(b, a, 27); c.distance = 17; c.x = 15;
  tick(b, blameRules.maxLifetime + .01);
  assert.equal(c.hp, 115); assert.equal(a.hp, 173); assert.equal(a.blamePan, null);
  assert.equal(b.blamePans.length, 0); assert.ok(!b.effects.some(e => e.type === 'blame-contact'));
});

test('no teammate: every hit is self damage with normal reaction, then one death/reward', () => {
  const { b, a } = setup(false); a.hp = 20; const gold = b.gold, reactions = new Map();
  hit(b, a, 12, reactions); assert.equal(a.hp, 8); assert.ok(reactions.has(a));
  assert.equal(b.blamePans.length, 0); assert.ok(b.effects.some(e => e.type === 'impact'));
  hit(b, a, 12); hit(b, a, 12);
  assert.equal(a.hp, 0); assert.equal(b.gold, gold + 22); assert.equal(b.kills, 1);
  assert.equal(b.effects.filter(e => e.type === 'down').length, 1);
});

test('a newly arriving teammate allows a launch despite an old hit animation', () => {
  const { b, a, c } = setup(false); const reactions = new Map(); hit(b, a, 12, reactions);
  a.hit = .1; a.hitFeedback = weapons.stapler.hitFeedback; b.enemies.push(c); hit(b, a, 12, reactions);
  assert.equal(a.hp, 161); assert.equal(c.hp, 115); assert.equal(a.hit, 0);
  assert.ok(!reactions.has(a)); assert.equal(b.blamePans.length, 1);
});

test('lethal deferred damage gives reward only on contact and never spills back', () => {
  const { b, a, c } = setup(); c.hp = 5; const gold = b.gold; hit(b, a, 12);
  assert.equal(c.hp, 5); assert.equal(b.gold, gold); assert.equal(b.kills, 0);
  tick(b, .34); assert.equal(c.hp, 0); assert.equal(a.hp, 173); assert.equal(b.gold, gold + 22);
  tick(b, .1); assert.equal(b.kills, 1); assert.equal(b.gold, gold + 22);
});

test('sender can die in flight while its already launched pot still contacts the teammate', () => {
  const { b, a, c } = setup(); a.hp = 5; hit(b, a, 12); hit(b, a, 10);
  assert.equal(a.hp, 0); assert.equal(b.blamePans.length, 1);
  tick(b, .34); assert.equal(c.hp, 103); assert.equal(b.blamePans.length, 0);
});

test('a recipient shifter cannot rethrow transferred damage or cancel its own independent pot', () => {
  const { b, a } = setup(false); const c = enemy(3, 'blame-shifter', 1); b.enemies.push(c);
  hit(b, a, 27); hit(b, c, 12);
  assert.equal(b.blamePans.length, 2); assert.deepEqual([a.hp, c.hp], [173, 173]);
  tick(b, .48); assert.deepEqual([a.hp, c.hp], [161, 146]);
  assert.equal(b.blamePans.length, 0); assert.equal(b.effects.filter(e => e.type === 'blame-contact').length, 2);
});

test('area native damage is immediate and additional transferred damage arrives later', () => {
  const { b, a, c } = setup(); hit(b, a, 18); hit(b, c, 18);
  assert.deepEqual([a.hp, c.hp], [173, 97]); tick(b, .34); assert.deepEqual([a.hp, c.hp], [173, 79]);
});

test('pan saves damage/feedback independently of later changes to its source attack', () => {
  const { b, a, c } = setup(); const attack = { weapon: weapons.stapler, damage: 12, hitFeedback: { ...weapons.stapler.hitFeedback } };
  hitEnemy(b, a, attack, a.x, a.y, new Map()); attack.damage = 999; attack.hitFeedback.reactionDuration = 0;
  tick(b, .34); assert.equal(c.hp, 103); assert.ok(c.hit > 0);
});

test('periodic coffee damage remains independent of ordinary body-reaction animation after transfer', () => {
  const { b, a, c } = setup(); const attack = { weapon: weapons.coffeeMachine, damage: 2, hitFeedback: weapons.coffeeMachine.hitFeedback };
  hitEnemy(b, a, attack, a.x, a.y); tick(b, .34);
  assert.equal(c.hp, 113); assert.equal(c.hit, 0);
});

test('control and hit-reaction protection do not prevent launch or move the control to the teammate', () => {
  const { b, a, c } = setup(); a.reactionReadyAt = 999; a.stunUntil = 2; a.paperSlowUntil = [2, 0, 0];
  hit(b, a, 27); tick(b, .34);
  assert.equal(a.hp, 173); assert.equal(c.hp, 88); assert.equal(a.stunUntil, 2);
  assert.equal(c.stunUntil, undefined); assert.deepEqual(a.paperSlowUntil, [2, 0, 0]);
});

test('loss/victory/restart clear in-flight pans and prohibit later contact damage', () => {
  const { b, a, c } = setup(); c.distance = c.x = 5; hit(b, a, 1);
  const escape = enemy(99, 'office-worker', 2); escape.distance = 999; b.enemies.push(escape); b.lives = 1;
  tick(b, .01); assert.equal(b.phase, 'lost'); assert.equal(a.blamePan, null); assert.equal(b.blamePans.length, 0);
  const hp = c.hp; tick(b, 1); assert.equal(c.hp, hp);
  const end = setup(); hit(end.b, end.a, 1); end.b.wave = 2; end.b.waveSpawned = waves[2].count; end.b.enemies = [];
  tick(end.b, .01); assert.equal(end.b.phase, 'clockout'); assert.equal(end.b.blamePans.length, 0);
  assert.equal(newBattle().blamePans.length, 0);
});

for (const [name, weapon] of Object.entries(weapons)) for (let level = 0; level < 3; level++) {
  test(`${name} V${level + 1} real first hit launches and contact applies the saved damage`, () => {
    const { b, a, c } = setup();
    const tower = { type: 'tower', x: 2, y: 3, w: 1, h: 1, weapon, level, fire: 0, flash: 0,
      cooldown: 0, aimX: 0, aimY: -1, cells: ['2,3'] };
    b.towers = [tower]; selectPriorityTarget(b, a);
    for (let frame = 0; frame < 110 && !b.blamePans.length; frame++) tick(b, 1 / 60);
    assert.equal(b.blamePans.length, 1); assert.equal(a.hp, 173);
    const pan = b.blamePans[0]; assert.equal(pan.attack.damage, weapon.levels[level].damage);
    if (name === 'messageStorm') assert.ok(a.stunUntil > b.clock);
    if (name === 'shredder') assert.ok(a.paperSlowUntil[level] > b.clock);
    if (name === 'coffeeMachine') assert.ok(b.coffeeStains.length > 0);
    for (let frame = 0; frame < 30 && b.blamePans.includes(pan); frame++) tick(b, 1 / 60);
    assert.ok(!b.blamePans.includes(pan)); assert.ok(c.hp < 115);
    assert.ok(b.effects.some(e => e.type === 'blame-contact' && e.damage === weapon.levels[level].damage));
  });
}


test('a common 1.1-cell throw remains visibly airborne for over half a second', () => {
  const { b, a, c } = setup(); c.x = c.distance = 3.1; hit(b, a, 12);
  tick(b, .5); assert.equal(c.hp, 115); assert.equal(b.blamePans.length, 1); assert.ok(a.blamePan);
  tick(b, .04); assert.equal(c.hp, 103); assert.equal(b.blamePans.length, 0); assert.equal(a.blamePan, null);
});

function exitBoundary(frameParts, recipientX, panX, hp = 10, stunUntil = 0) {
  const b = newBattle(); b.phase = 'running'; b.blameRandom = () => 0;
  const make = (x, type, health, order) => ({ ...enemy(x, type, order),
    y: 5, distance: x + 5, remaining: 20 - x, hp: health,
    stats: { hp: health, speed: .75, reward: 18 }, stunUntil });
  const a = make(panX, 'blame-shifter', 173, 0), c = make(recipientX, 'office-worker', hp, 1);
  b.enemies = [a, c]; hit(b, a, 12);
  for (const part of frameParts) tick(b, part);
  return { hp: c.hp, kills: b.kills, escaped: b.escaped, lives: b.lives,
    gold: b.gold, pans: b.blamePans.length };
}

test('pot contact before a same-frame escape kills identically in a normal frame and two half frames', () => {
  const full = exitBoundary([1 / 60], 19.99, 19.685);
  assert.deepEqual(full, { hp: 0, kills: 1, escaped: 0, lives: 5, gold: 1018, pans: 0 });
  assert.deepEqual(full, exitBoundary([1 / 120, 1 / 120], 19.99, 19.685));
});

test('escape before pot contact must still cancel damage and release the sender', () => {
  const full = exitBoundary([1 / 60], 19.99, 19.675);
  assert.deepEqual(full, { hp: 10, kills: 0, escaped: 1, lives: 4, gold: 1000, pans: 0 });
  assert.deepEqual(full, exitBoundary([1 / 120, 1 / 120], 19.99, 19.675));
});

test('same-frame pot contact can damage a surviving recipient before it escapes', () => {
  assert.deepEqual(exitBoundary([1 / 60], 19.99, 19.685, 100),
    { hp: 88, kills: 0, escaped: 1, lives: 4, gold: 1000, pans: 0 });
});

test('a large frame retains the live trajectory through the exit boundary', () => {
  assert.deepEqual(exitBoundary([1], 19.8, 19.35), exitBoundary(Array(60).fill(1 / 60), 19.8, 19.35));
});
