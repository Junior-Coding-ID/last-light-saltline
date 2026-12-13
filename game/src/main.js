// LAST LIGHT: THE SALTLINE — input, loop, and screenshot scenes.
// ?seed=N replays a deterministic evening. ?scene=1..4 poses a real sim
// state (built through the same landSpecies / buy / startFight paths a
// player uses) and freezes it, so screenshots are renders of the game,
// not mock-ups.
(function () {
  'use strict';

  var params = new URLSearchParams(location.search);
  var seed = parseInt(params.get('seed') || '20261214', 10);
  var scene = parseInt(params.get('scene') || '0', 10);

  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var sim = window.SALTLINE_SIM.createSim(seed);
  var species = {};
  window.SALTLINE_CONFIG.species.forEach(function (s) { species[s.id] = s; });

  // Land a list of species at spread-out clock times, through the real
  // economy path, then set the evening clock.
  function poseLog(ids, fromElapsed, toElapsed) {
    ids.forEach(function (id, i) {
      sim.elapsed = fromElapsed + (toElapsed - fromElapsed) * (i / Math.max(1, ids.length - 1));
      sim.landSpecies(species[id]);
    });
  }

  function poseScene(n) {
    if (n === 1) {
      // Cover: silver tarpon half-breaching, 18:41, DAY $348 of $360 —
      // this fish wins the evening. Seven landed: a tarpon, six snappers.
      poseLog(['snapper', 'snapper', 'tarpon', 'snapper', 'snapper', 'snapper', 'snapper'], 14, 138);
      sim.buy('braided');
      sim.buy('glow');
      sim.elapsed = 151.5; // 18:41
      sim.startFight(species.tarpon);
      sim.lineOut = 14.5;
      sim.tension = 92;
      sim.message = 'SILVER TARPON ON — $348 banked, this fish closes the day.';
      return 3.74; // breach apex
    }
    if (n === 2) {
      // The lure hanging in tarpon water, strata labelled.
      poseLog(['jack', 'snapper', 'jack', 'snapper'], 16, 92);
      sim.elapsed = 108; // 18:12
      sim.phase = 'wait';
      sim.depth = 27;
      sim.targetDepth = 27;
      sim.biteTimer = 2.2;
      sim.message = 'Lure hanging at 27m — Silver Tarpon water. A/D to work it.';
      return 1.4;
    }
    if (n === 3) {
      // Shop tab with real cash and one item already rigged.
      poseLog(['snapper', 'tarpon'], 18, 58);
      sim.buy('glow');
      sim.elapsed = 72; // 17:48
      sim.tab = 'shop';
      sim.phase = 'aim';
      sim.message = 'Glow Lure rigged. Bite window +0.4s. Spend cash — DAY VALUE never drops.';
      return 0.8;
    }
    if (n === 4) {
      // Closed evening: quota beaten, log in the sidebar.
      poseLog(['jack', 'snapper', 'tarpon', 'snapper', 'snapper', 'tarpon'], 15, 168);
      sim.buy('braided');
      sim.elapsed = 179.99;
      sim.phase = 'aim';
      sim.update(0.05); // 19:00 falls; the evening closes through the sim
      sim.tab = 'log';
      return 2.2;
    }
    return 0;
  }

  if (scene >= 1 && scene <= 4) {
    var frozenT = poseScene(scene);
    window.SALTLINE_RENDER.draw(ctx, sim, frozenT);
    return;
  }

  var keys = {};
  function isPressKey(e) { return e.code === 'Space'; }

  canvas.addEventListener('mousedown', function (e) {
    var rect = canvas.getBoundingClientRect();
    var x = (e.clientX - rect.left) * (canvas.width / rect.width);
    var y = (e.clientY - rect.top) * (canvas.height / rect.height);
    if (x >= window.SALTLINE_CONFIG.playW) {
      // Sidebar clicks: tabs, then shop rows.
      if (y >= 396 && y <= 436) {
        sim.tab = x < window.SALTLINE_CONFIG.playW + 120 ? 'log' : 'shop';
        return;
      }
      if (sim.tab === 'shop') {
        var idx = Math.floor((y - 450) / 108);
        if (idx >= 0 && idx < window.SALTLINE_CONFIG.shop.length) {
          sim.buy(window.SALTLINE_CONFIG.shop[idx].id);
        }
      }
      return;
    }
    sim.pressDown();
  });
  window.addEventListener('mouseup', function () { sim.pressUp(); });

  window.addEventListener('keydown', function (e) {
    if (e.code === 'Tab') { e.preventDefault(); sim.tab = 'shop'; return; }
    if (e.repeat) return;
    keys[e.code] = true;
    if (isPressKey(e)) { e.preventDefault(); sim.pressDown(); }
    else if (e.code === 'KeyL') sim.tab = 'log';
    else if (e.code === 'Digit1') sim.buy('braided');
    else if (e.code === 'Digit2') sim.buy('glow');
    else if (e.code === 'Digit3') sim.buy('net');
    else if (e.code === 'KeyR') {
      sim = window.SALTLINE_SIM.createSim(seed + Math.floor(Math.random() * 100000));
    }
  });
  window.addEventListener('keyup', function (e) {
    keys[e.code] = false;
    if (isPressKey(e)) sim.pressUp();
  });

  var last = performance.now();
  var t = 0;
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    if (keys.KeyA || keys.ArrowLeft) sim.adjustDepth(-1, dt);
    if (keys.KeyD || keys.ArrowRight) sim.adjustDepth(1, dt);
    sim.update(dt);
    window.SALTLINE_RENDER.draw(ctx, sim, t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
