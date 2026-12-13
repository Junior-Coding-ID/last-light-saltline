// LAST LIGHT: THE SALTLINE — simulation. Pure logic, no DOM, seeded RNG so
// an evening replays exactly. The renderer only reads this state; every
// number on screen (DAY VALUE, CATCH, CASH, tension, depth) comes from here.
(function (root) {
  'use strict';

  var CONFIG = root.SALTLINE_CONFIG ||
    (typeof require !== 'undefined' ? require('./config.js') : null);

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function speciesAtDepth(depth) {
    for (var i = 0; i < CONFIG.species.length; i++) {
      var s = CONFIG.species[i];
      if (depth >= s.depthMin && depth < s.depthMax) return s;
    }
    return CONFIG.species[CONFIG.species.length - 1];
  }

  function createSim(seed) {
    var rng = mulberry32(seed == null ? 20261214 : seed);

    var sim = {
      phase: 'aim', // aim charge cast wait bite fight landed lost end
      elapsed: 0, // seconds of the 180s evening
      dayValue: 0, // gross worth of everything landed; shop never lowers it
      cash: CONFIG.startCash,
      catches: 0,
      log: [], // {name, value, clock}
      owned: {}, // shop id -> true
      tab: 'log', // sidebar tab: 'log' | 'shop'
      power: 0, // cast charge 0..100
      powerDir: 1,
      depth: 0, // lure depth in metres
      targetDepth: 0,
      holding: false,
      biteTimer: 0, // time until the bite (wait) / window left (bite)
      hooked: null, // species on the line
      lineOut: 0,
      tension: 0,
      surging: false,
      surgeTimer: 0,
      breakTimer: 0,
      slackTimer: 0,
      cardTimer: 0,
      lastCatch: null,
      message: 'Hold to charge the cast. Deep water holds the tarpon.',
      won: false,
      quotaMetAt: null
    };

    function tensionCap() {
      return CONFIG.tensionCap * (sim.owned.braided ? 1.25 : 1);
    }
    function biteWindow() {
      return CONFIG.biteWindow + (sim.owned.glow ? 0.4 : 0);
    }
    function landingRadius() {
      return CONFIG.landingLine * (sim.owned.net ? 1.3 : 1);
    }

    sim.tensionCap = tensionCap;
    sim.biteWindow = biteWindow;
    sim.landingRadius = landingRadius;

    sim.clock = function () {
      var mins = 17 * 60 + (sim.elapsed / CONFIG.sessionSeconds) * 120;
      mins = Math.min(mins, 19 * 60);
      var h = Math.floor(mins / 60);
      var m = Math.floor(mins % 60);
      return h + ':' + (m < 10 ? '0' : '') + m;
    };

    sim.timeLeft = function () {
      return Math.max(0, CONFIG.sessionSeconds - sim.elapsed);
    };

    function finishEvening() {
      sim.phase = 'end';
      sim.won = sim.dayValue >= CONFIG.quota;
      sim.message = sim.won
        ? 'The light dies on a day worth $' + sim.dayValue + '.'
        : 'Dark water. The day closed at $' + sim.dayValue + ' of $' + CONFIG.quota + '.';
    }

    function backToAim(msg) {
      sim.hooked = null;
      sim.power = 0;
      sim.powerDir = 1;
      sim.depth = 0;
      sim.tension = 0;
      sim.breakTimer = 0;
      sim.slackTimer = 0;
      sim.surging = false;
      if (sim.elapsed >= CONFIG.sessionSeconds) { finishEvening(); return; }
      sim.phase = 'aim';
      if (msg) sim.message = msg;
    }

    // Record a landed fish. The one path money enters the day: used by the
    // fight, and by scene posing, so a posed log is a real log.
    sim.landSpecies = function (species) {
      sim.dayValue += species.value;
      sim.cash += species.value;
      sim.catches += 1;
      sim.lastCatch = species;
      sim.log.push({ name: species.name, value: species.value, clock: sim.clock() });
      if (sim.dayValue >= CONFIG.quota && sim.quotaMetAt == null) {
        sim.quotaMetAt = sim.clock();
      }
    };

    sim.buy = function (id) {
      for (var i = 0; i < CONFIG.shop.length; i++) {
        var item = CONFIG.shop[i];
        if (item.id !== id) continue;
        if (sim.owned[id]) return false;
        if (sim.cash < item.price) {
          sim.message = 'Not enough cash for ' + item.name + ' ($' + item.price + ').';
          return false;
        }
        sim.cash -= item.price;
        sim.owned[id] = true;
        sim.message = item.name + ' rigged. ' + item.blurb + '.';
        return true;
      }
      return false;
    };

    function startFight(species) {
      sim.hooked = species;
      sim.phase = 'fight';
      sim.lineOut = CONFIG.fightStartLine;
      sim.tension = 38;
      sim.breakTimer = 0;
      sim.slackTimer = 0;
      sim.surging = false;
      sim.surgeTimer = CONFIG.surgeEveryMin +
        rng() * (CONFIG.surgeEveryMax - CONFIG.surgeEveryMin);
      sim.message = species.hero
        ? 'SILVER TARPON ON. Ease off through every surge.'
        : species.name + ' on. Hold to reel, release to ease.';
    }
    sim.startFight = startFight;

    sim.pressDown = function () {
      sim.holding = true;
      if (sim.phase === 'aim') {
        sim.phase = 'charge';
        sim.power = 0;
        sim.powerDir = 1;
      } else if (sim.phase === 'bite') {
        startFight(speciesAtDepth(sim.depth));
      }
    };

    sim.pressUp = function () {
      sim.holding = false;
      if (sim.phase === 'charge') {
        sim.targetDepth = (sim.power / 100) * CONFIG.maxDepth;
        sim.depth = 0;
        sim.phase = 'cast';
        sim.cardTimer = 0.75; // lure flight + sink
        sim.message = 'Cast away — lure sinking to ' +
          sim.targetDepth.toFixed(0) + 'm.';
      }
    };

    // A/D (or arrows) work the lure shallower/deeper while it hangs.
    sim.adjustDepth = function (dir, dt) {
      if (sim.phase !== 'wait' && sim.phase !== 'bite') return;
      sim.depth = clamp(sim.depth + dir * 7 * dt, 0, CONFIG.maxDepth);
      sim.targetDepth = sim.depth;
    };

    sim.update = function (dt) {
      if (sim.phase === 'end') return;

      // The clock waits while a fish is on (last-fish grace at 19:00).
      var clockHeld = sim.phase === 'fight' || sim.phase === 'bite';
      if (!clockHeld || sim.elapsed < CONFIG.sessionSeconds) {
        sim.elapsed = Math.min(CONFIG.sessionSeconds, sim.elapsed + dt);
      }
      if (sim.elapsed >= CONFIG.sessionSeconds &&
          (sim.phase === 'aim' || sim.phase === 'charge' ||
           sim.phase === 'cast' || sim.phase === 'wait')) {
        finishEvening();
        return;
      }

      switch (sim.phase) {
        case 'charge': {
          sim.power += sim.powerDir * (100 / CONFIG.chargeSeconds) * dt;
          if (sim.power >= 100) { sim.power = 100; sim.powerDir = -1; }
          if (sim.power <= 0) { sim.power = 0; sim.powerDir = 1; }
          break;
        }
        case 'cast': {
          sim.depth += (sim.targetDepth - sim.depth) * Math.min(1, dt * 3.2);
          sim.cardTimer -= dt;
          if (sim.cardTimer <= 0) {
            sim.depth = sim.targetDepth;
            sim.phase = 'wait';
            var deep = sim.depth / CONFIG.maxDepth;
            sim.biteTimer = (CONFIG.biteDelayMin +
              rng() * (CONFIG.biteDelayMax - CONFIG.biteDelayMin)) * (1 + deep * 0.7);
            sim.message = 'Lure hanging at ' + sim.depth.toFixed(0) +
              'm — ' + speciesAtDepth(sim.depth).name + ' water. A/D to work it.';
          }
          break;
        }
        case 'wait': {
          sim.biteTimer -= dt;
          if (sim.biteTimer <= 0) {
            sim.phase = 'bite';
            sim.biteTimer = biteWindow();
            sim.message = 'BITE — SPACE / CLICK TO HOOK!';
          }
          break;
        }
        case 'bite': {
          sim.biteTimer -= dt;
          if (sim.biteTimer <= 0) {
            backToAim('It spat the lure. Cast again — deeper, this time.');
          }
          break;
        }
        case 'fight': {
          var sp = sim.hooked;
          sim.surgeTimer -= dt;
          if (!sim.surging && sim.surgeTimer <= 0) {
            sim.surging = true;
            sim.surgeTimer = CONFIG.surgeSeconds;
          } else if (sim.surging && sim.surgeTimer <= 0) {
            sim.surging = false;
            sim.surgeTimer = CONFIG.surgeEveryMin +
              rng() * (CONFIG.surgeEveryMax - CONFIG.surgeEveryMin);
          }
          if (sim.holding) {
            var rate = CONFIG.reelRate * (sim.tension > tensionCap() * 0.85 ? 0.4 : 1);
            sim.lineOut -= rate * dt;
            sim.tension += (24 * sp.strength + (sim.surging ? 36 : 0)) * dt;
          } else {
            sim.tension -= 40 * dt;
            sim.lineOut += (1.1 * sp.strength + (sim.surging ? 3.4 : 0)) * dt;
          }
          sim.lineOut = clamp(sim.lineOut, 0, CONFIG.maxDepth);
          sim.tension = clamp(sim.tension, 0, tensionCap());

          if (sim.tension >= tensionCap()) {
            sim.breakTimer += dt;
            if (sim.breakTimer >= CONFIG.breakHoldSeconds) {
              sim.phase = 'lost';
              sim.cardTimer = 1.6;
              sim.message = 'LINE PARTED at full tension. The ' +
                sp.name + ' keeps the lure.';
              break;
            }
          } else {
            sim.breakTimer = Math.max(0, sim.breakTimer - dt * 2);
          }

          if (sim.tension <= 0.5) {
            sim.slackTimer += dt;
            if (sim.slackTimer >= 1.5) {
              sim.phase = 'lost';
              sim.cardTimer = 1.6;
              sim.message = 'Slack line — the hook slipped free.';
              break;
            }
          } else {
            sim.slackTimer = 0;
          }

          if (sim.lineOut <= landingRadius()) {
            sim.landSpecies(sp);
            sim.phase = 'landed';
            sim.cardTimer = 1.7;
            sim.message = sp.name + ' landed — +$' + sp.value +
              '. DAY VALUE $' + sim.dayValue + ' / $' + CONFIG.quota + '.';
          }
          break;
        }
        case 'landed':
        case 'lost': {
          sim.cardTimer -= dt;
          if (sim.cardTimer <= 0) backToAim(sim.message);
          break;
        }
      }
    };

    return sim;
  }

  var api = { createSim: createSim, speciesAtDepth: speciesAtDepth, CONFIG: CONFIG };
  root.SALTLINE_SIM = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
