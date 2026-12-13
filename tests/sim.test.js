// Headless tests for LAST LIGHT: THE SALTLINE. Run: node tests/sim.test.js
'use strict';
const assert = require('node:assert');
const { createSim, speciesAtDepth, CONFIG } = require('../game/src/sim.js');

const DT = 1 / 60;
function step(sim, seconds) {
  for (let t = 0; t < seconds; t += DT) sim.update(DT);
}
const species = {};
CONFIG.species.forEach((s) => { species[s.id] = s; });

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log('ok -', name);
}

test('strata map depth to species and price', () => {
  assert.strictEqual(speciesAtDepth(3).id, 'minnow');
  assert.strictEqual(speciesAtDepth(10).id, 'jack');
  assert.strictEqual(speciesAtDepth(20).id, 'snapper');
  assert.strictEqual(speciesAtDepth(30).id, 'tarpon');
  assert.strictEqual(species.tarpon.value, 120);
});

test('cast power maps onto depth (full power = tarpon water)', () => {
  const sim = createSim(7);
  sim.pressDown();
  step(sim, CONFIG.chargeSeconds); // full charge
  assert.ok(sim.power > 98, 'power ' + sim.power);
  sim.pressUp();
  step(sim, 1);
  assert.strictEqual(sim.phase, 'wait');
  assert.ok(sim.depth > 33, 'depth ' + sim.depth);
  assert.strictEqual(speciesAtDepth(sim.depth).id, 'tarpon');
});

test('short cast stays in minnow water', () => {
  const sim = createSim(7);
  sim.pressDown();
  step(sim, CONFIG.chargeSeconds * 0.12);
  sim.pressUp();
  step(sim, 1);
  assert.strictEqual(sim.phase, 'wait');
  assert.ok(sim.depth < 6, 'depth ' + sim.depth);
});

test('bite window: hook inside it, lose the fish outside it', () => {
  const sim = createSim(11);
  sim.phase = 'wait';
  sim.depth = 27;
  sim.biteTimer = 0.01;
  step(sim, 0.1);
  assert.strictEqual(sim.phase, 'bite');
  sim.pressDown();
  assert.strictEqual(sim.phase, 'fight');
  assert.strictEqual(sim.hooked.id, 'tarpon');
  assert.strictEqual(sim.lineOut, CONFIG.fightStartLine);

  const sim2 = createSim(11);
  sim2.phase = 'wait';
  sim2.depth = 27;
  sim2.biteTimer = 0.01;
  step(sim2, 0.1 + CONFIG.biteWindow + 0.2);
  assert.strictEqual(sim2.phase, 'aim'); // spat the lure
});

test('pinned tension parts the line after 0.5s at the cap', () => {
  const sim = createSim(3);
  sim.startFight(species.tarpon);
  sim.holding = true; // never ease off
  for (let t = 0; t < 12 && sim.phase === 'fight'; t += DT) sim.update(DT);
  assert.strictEqual(sim.phase, 'lost');
  assert.match(sim.message, /LINE PARTED/);
});

test('working the tension lands the tarpon and pays $120', () => {
  const sim = createSim(5);
  sim.startFight(species.tarpon);
  for (let t = 0; t < 90 && sim.phase === 'fight'; t += DT) {
    sim.holding = sim.tension < 68 && !sim.surging;
    sim.update(DT);
  }
  assert.strictEqual(sim.phase, 'landed');
  assert.strictEqual(sim.dayValue, 120);
  assert.strictEqual(sim.catches, 1);
  assert.strictEqual(sim.cash, CONFIG.startCash + 120);
});

test('shop spends cash, never DAY VALUE; effects are real', () => {
  const sim = createSim(9);
  sim.landSpecies(species.tarpon); // day 120, cash 160
  assert.strictEqual(sim.buy('braided'), true);
  assert.strictEqual(sim.dayValue, 120);
  assert.strictEqual(sim.cash, 100);
  assert.strictEqual(sim.tensionCap(), 125);
  assert.strictEqual(sim.buy('glow'), true);
  assert.strictEqual(sim.biteWindow(), CONFIG.biteWindow + 0.4);
  assert.strictEqual(sim.buy('net'), false); // cash 55 < 80
  sim.landSpecies(species.snapper);
  assert.strictEqual(sim.buy('net'), true);
  assert.ok(Math.abs(sim.landingRadius() - 2.6) < 1e-9);
  assert.strictEqual(sim.buy('net'), false); // already owned
});

test('win at quota, lose below it, when 19:00 falls', () => {
  const win = createSim(1);
  win.landSpecies(species.tarpon);
  win.landSpecies(species.tarpon);
  win.landSpecies(species.tarpon); // 360 exactly
  win.elapsed = CONFIG.sessionSeconds - 0.01;
  step(win, 0.1);
  assert.strictEqual(win.phase, 'end');
  assert.strictEqual(win.won, true);
  assert.strictEqual(win.clock(), '19:00');

  const lose = createSim(1);
  lose.landSpecies(species.snapper);
  lose.elapsed = CONFIG.sessionSeconds - 0.01;
  step(lose, 0.1);
  assert.strictEqual(lose.phase, 'end');
  assert.strictEqual(lose.won, false);
});

test('last-fish grace: the clock waits during a fight at 19:00', () => {
  const sim = createSim(2);
  sim.elapsed = CONFIG.sessionSeconds - 1;
  sim.startFight(species.jack);
  for (let t = 0; t < 3; t += DT) {
    sim.holding = sim.tension < 60 && !sim.surging;
    sim.update(DT);
  }
  assert.strictEqual(sim.phase, 'fight');
  assert.strictEqual(sim.elapsed, CONFIG.sessionSeconds);
});

test('same seed, same evening (deterministic bite timing)', () => {
  function firstBite(seed) {
    const sim = createSim(seed);
    sim.pressDown();
    step(sim, CONFIG.chargeSeconds * 0.8);
    sim.pressUp();
    let t = 0;
    while (sim.phase !== 'bite' && t < 30) { sim.update(DT); t += DT; }
    return t;
  }
  assert.strictEqual(firstBite(42), firstBite(42));
});

console.log('\n' + passed + ' tests passed');
