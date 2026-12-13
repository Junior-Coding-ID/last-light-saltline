// LAST LIGHT: THE SALTLINE — renderer. Bright last-light water so the cover
// reads at thumbnail size: pale teal sky, a low gold sun, labelled depth
// strata, and the silver tarpon half-breaching in a crown of white foam.
// Everything drawn here is sim state; there is no decorative fake HUD.
(function (root) {
  'use strict';

  var C = root.SALTLINE_CONFIG;
  var P = C.palette;
  var PLAY_W = C.playW;
  var HORIZON = 330;

  function depthToY(depth) { return HORIZON + (depth / C.maxDepth) * 545; }
  function depthToX(depth) { return 500 + (depth / C.maxDepth) * 660; }

  // Deterministic spray droplets around a breach (positions fixed, size
  // animated) so screenshots are stable frame to frame.
  var SPRAY = [];
  (function () {
    var s = 987654321;
    function rnd() { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff; }
    for (var i = 0; i < 90; i++) {
      SPRAY.push({ a: rnd() * Math.PI, r: 40 + rnd() * 300, size: 3 + rnd() * 11, ph: rnd() * 6.28 });
    }
  })();

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function text(ctx, str, x, y, font, color, align) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
  }

  // A fish drawn nose-right, centred on (0,0), `len` long. Caller rotates.
  function drawFish(ctx, len, species, t) {
    var h = len * 0.34;
    ctx.save();
    // Tail fin (forked), wagging.
    var wag = Math.sin(t * 7) * len * 0.03;
    ctx.fillStyle = species.hero ? '#9FB8C4' : species.color;
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, 0);
    ctx.lineTo(-len * 0.62, -h * 0.62 + wag);
    ctx.lineTo(-len * 0.55, 0);
    ctx.lineTo(-len * 0.62, h * 0.62 + wag);
    ctx.closePath();
    ctx.fill();
    // Dorsal fin.
    ctx.beginPath();
    ctx.moveTo(-len * 0.18, -h * 0.42);
    ctx.quadraticCurveTo(len * 0.02, -h * 0.95, len * 0.2, -h * 0.4);
    ctx.quadraticCurveTo(0, -h * 0.3, -len * 0.18, -h * 0.42);
    ctx.fill();
    // Body.
    var grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
    grad.addColorStop(0, species.color);
    grad.addColorStop(0.55, species.belly);
    grad.addColorStop(1, species.hero ? '#A9C2CE' : species.color);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-len * 0.48, 0);
    ctx.quadraticCurveTo(-len * 0.1, -h * 0.58, len * 0.3, -h * 0.34);
    ctx.quadraticCurveTo(len * 0.5, -h * 0.1, len * 0.52, 0);
    ctx.quadraticCurveTo(len * 0.5, h * 0.16, len * 0.28, h * 0.36);
    ctx.quadraticCurveTo(-len * 0.12, h * 0.56, -len * 0.48, 0);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(6,40,61,0.55)';
    ctx.lineWidth = Math.max(2, len * 0.006);
    ctx.stroke();
    // Scales: clipped arcs, the tarpon's armour.
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = species.hero ? 'rgba(90,125,145,0.5)' : 'rgba(6,40,61,0.22)';
    ctx.lineWidth = Math.max(1.5, len * 0.004);
    var cols = 9, rows = 4, i, j;
    for (i = 0; i < cols; i++) {
      for (j = 0; j < rows; j++) {
        var cx = -len * 0.4 + i * len * 0.095 + (j % 2) * len * 0.045;
        var cy = -h * 0.36 + j * h * 0.24;
        ctx.beginPath();
        ctx.arc(cx, cy, len * 0.055, Math.PI * 0.15, Math.PI * 0.95);
        ctx.stroke();
      }
    }
    // Lateral shine.
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(len * 0.05, -h * 0.18, len * 0.34, h * 0.1, -0.06, 0, 6.29);
    ctx.fill();
    ctx.restore();
    // Gill plate.
    ctx.strokeStyle = 'rgba(6,40,61,0.6)';
    ctx.lineWidth = Math.max(2, len * 0.007);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, h * 0.34, -1.15, 1.15);
    ctx.stroke();
    // Pectoral fin.
    ctx.fillStyle = species.hero ? '#8FA9B8' : species.color;
    ctx.beginPath();
    ctx.moveTo(len * 0.22, h * 0.18);
    ctx.quadraticCurveTo(len * 0.02, h * 0.62, -len * 0.08, h * 0.5);
    ctx.quadraticCurveTo(len * 0.08, h * 0.22, len * 0.22, h * 0.18);
    ctx.fill();
    // Eye + jaw.
    ctx.fillStyle = '#06283D';
    ctx.beginPath(); ctx.arc(len * 0.4, -h * 0.12, len * 0.022, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(len * 0.407, -h * 0.135, len * 0.008, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#06283D';
    ctx.lineWidth = Math.max(2, len * 0.006);
    ctx.beginPath();
    ctx.moveTo(len * 0.52, h * 0.02);
    ctx.quadraticCurveTo(len * 0.42, h * 0.14, len * 0.34, h * 0.12);
    ctx.stroke();
    ctx.restore();
  }

  function foamCrown(ctx, x, y, scale, t) {
    var i;
    ctx.save();
    // Crown sheet: overlapping white lobes along the waterline.
    for (i = 0; i < 26; i++) {
      var fx = x - 300 * scale + i * 24 * scale;
      var lift = Math.sin(i * 1.7 + t * 3) * 10 * scale;
      var r = (26 + 34 * Math.sin((i / 25) * Math.PI)) * scale;
      ctx.fillStyle = 'rgba(234,246,255,0.92)';
      ctx.beginPath();
      ctx.arc(fx, y - r * 0.35 + lift, r, 0, 6.29);
      ctx.fill();
    }
    // Spray droplets arcing off the breach.
    for (i = 0; i < SPRAY.length; i++) {
      var d = SPRAY[i];
      var bob = Math.sin(t * 4 + d.ph) * 8;
      var dx = x + Math.cos(d.a) * d.r * scale * 1.25;
      var dy = y - Math.sin(d.a) * d.r * scale * 0.85 + bob;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(dx, dy, d.size * scale, 0, 6.29);
      ctx.fill();
    }
    // Ripples.
    ctx.strokeStyle = 'rgba(234,246,255,0.55)';
    for (i = 0; i < 3; i++) {
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(x, y + 14 + i * 20, (330 + i * 90) * scale, (26 + i * 9) * scale, 0, 0, 6.29);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWorld(ctx, sim, t) {
    var frac = sim.elapsed / C.sessionSeconds;
    // Sky: bright teal melting to gold at the horizon; deepens as light dies.
    var sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
    sky.addColorStop(0, frac > 0.85 ? '#4E9DB8' : P.skyTop);
    sky.addColorStop(0.62, P.skyMid);
    sky.addColorStop(1, P.horizon);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, PLAY_W, HORIZON);
    // Sun: big disc sinking to the horizon line.
    var sunX = 1060, sunY = 120 + frac * 185, sunR = 86;
    var glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 300);
    glow.addColorStop(0, 'rgba(255,243,196,0.95)');
    glow.addColorStop(0.35, 'rgba(255,200,87,0.45)');
    glow.addColorStop(1, 'rgba(255,200,87,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sunX - 300, sunY - 300, 600, 600);
    ctx.fillStyle = P.sun;
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, 6.29); ctx.fill();
    ctx.fillStyle = P.sunCore;
    ctx.beginPath(); ctx.arc(sunX, sunY, sunR * 0.78, 0, 6.29); ctx.fill();
    // Distant headland + birds.
    ctx.fillStyle = 'rgba(11,79,108,0.75)';
    ctx.beginPath();
    ctx.moveTo(0, HORIZON);
    ctx.quadraticCurveTo(240, HORIZON - 74, 520, HORIZON - 26);
    ctx.quadraticCurveTo(700, HORIZON - 6, 860, HORIZON);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(6,40,61,0.8)';
    ctx.lineWidth = 3;
    for (var b = 0; b < 5; b++) {
      var bx = 300 + b * 130 + Math.sin(t * 0.7 + b) * 14;
      var by = 92 + (b % 3) * 34 + Math.cos(t + b * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 16, by);
      ctx.quadraticCurveTo(bx - 5, by - 9, bx, by);
      ctx.quadraticCurveTo(bx + 5, by - 9, bx + 16, by);
      ctx.stroke();
    }
    // Water body.
    var water = ctx.createLinearGradient(0, HORIZON, 0, C.height);
    water.addColorStop(0, P.waterTop);
    water.addColorStop(0.45, P.waterMid);
    water.addColorStop(1, P.waterDeep);
    ctx.fillStyle = water;
    ctx.fillRect(0, HORIZON, PLAY_W, C.height - HORIZON);
    // Sun glitter path.
    ctx.fillStyle = 'rgba(255,200,87,0.35)';
    for (var g = 0; g < 34; g++) {
      var gy = HORIZON + 12 + g * 15;
      var gw = 60 + g * 7 + Math.sin(t * 2.4 + g * 1.9) * 26;
      ctx.fillRect(sunX - gw / 2, gy, gw, 4);
    }
    // Strata bands + labels (depth decides the species).
    var bandColors = ['rgba(255,255,255,0.10)', 'rgba(255,200,87,0.10)',
      'rgba(242,112,89,0.12)', 'rgba(217,230,236,0.16)'];
    C.species.forEach(function (sp, i) {
      var y0 = depthToY(sp.depthMin), y1 = depthToY(sp.depthMax);
      ctx.fillStyle = bandColors[i];
      ctx.fillRect(0, y0, PLAY_W, y1 - y0);
      ctx.strokeStyle = 'rgba(234,246,255,0.4)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      ctx.beginPath(); ctx.moveTo(0, y0); ctx.lineTo(PLAY_W, y0); ctx.stroke();
      ctx.setLineDash([]);
      // Label pill at the right edge of the playfield.
      var label = sp.depthMin + '–' + sp.depthMax + 'm  ' + sp.name.toUpperCase() + '  $' + sp.value;
      ctx.font = '700 19px system-ui, sans-serif';
      var w = ctx.measureText(label).width + 26;
      ctx.fillStyle = 'rgba(8,19,31,0.72)';
      rr(ctx, PLAY_W - w - 14, y0 + 8, w, 32, 16);
      ctx.fill();
      text(ctx, label, PLAY_W - w / 2 - 14, y0 + 31,
        '700 19px system-ui, sans-serif', sp.hero ? P.gold : P.foam, 'center');
    });
    // Surface sparkle.
    ctx.strokeStyle = 'rgba(234,246,255,0.65)';
    ctx.lineWidth = 3;
    for (var wv = 0; wv < 16; wv++) {
      var wx = 60 + wv * 84 + Math.sin(t * 1.6 + wv * 2.2) * 12;
      ctx.beginPath();
      ctx.moveTo(wx, HORIZON + 4 + (wv % 3) * 7);
      ctx.quadraticCurveTo(wx + 22, HORIZON - 3 + (wv % 3) * 7, wx + 46, HORIZON + 4 + (wv % 3) * 7);
      ctx.stroke();
    }
  }

  function drawAngler(ctx, sim, t) {
    // Pier.
    ctx.fillStyle = '#5A3D28';
    ctx.fillRect(0, 586, 330, 20);
    ctx.fillStyle = '#6E4C33';
    for (var i = 0; i < 6; i++) ctx.fillRect(8 + i * 54, 582, 46, 8);
    ctx.fillStyle = '#46301F';
    ctx.fillRect(36, 606, 18, 220);
    ctx.fillRect(268, 606, 18, 240);
    // Angler silhouette, leaning into the fight.
    var lean = sim.phase === 'fight' ? 14 : 0;
    ctx.fillStyle = P.ink;
    ctx.beginPath(); ctx.arc(168 + lean, 452, 24, 0, 6.29); ctx.fill(); // head
    ctx.fillRect(140 + lean, 428, 58, 10); // cap brim
    ctx.save();
    ctx.translate(166, 478);
    ctx.rotate((lean ? -0.14 : -0.04));
    rr(ctx, -22, 0, 46, 84, 16); ctx.fill(); // torso
    ctx.restore();
    ctx.strokeStyle = P.ink;
    ctx.lineWidth = 17;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(158, 552); ctx.lineTo(128, 586); ctx.stroke(); // legs
    ctx.beginPath(); ctx.moveTo(180, 552); ctx.lineTo(212, 586); ctx.stroke();
    ctx.lineWidth = 13;
    ctx.beginPath(); ctx.moveTo(182 + lean, 492); ctx.lineTo(232 + lean, 452); ctx.stroke(); // arms to rod
    // Rod: butt in hands, tip bends toward the fish under tension.
    var bend = sim.phase === 'fight' ? sim.tension / sim.tensionCap() : 0;
    var tipX = 432 + bend * 72;
    var tipY = 248 + bend * 58;
    ctx.strokeStyle = '#2B1B10';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(196 + lean, 486);
    ctx.quadraticCurveTo(316, 352 + bend * 44, tipX, tipY);
    ctx.stroke();
    return { x: tipX, y: tipY };
  }

  function drawLine(ctx, from, to, sag) {
    ctx.strokeStyle = 'rgba(6,40,61,0.65)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 + sag, to.x, to.y);
    ctx.stroke();
    ctx.strokeStyle = P.line;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.quadraticCurveTo((from.x + to.x) / 2, (from.y + to.y) / 2 + sag, to.x, to.y);
    ctx.stroke();
  }

  function drawPlayfield(ctx, sim, t) {
    drawWorld(ctx, sim, t);
    var rodTip = drawAngler(ctx, sim, t);

    if (sim.phase === 'cast' || sim.phase === 'wait' || sim.phase === 'bite') {
      var lx = depthToX(sim.depth), ly = depthToY(sim.depth);
      drawLine(ctx, rodTip, { x: lx, y: ly }, 26);
      // Lure: glowing jig.
      var pulse = sim.phase === 'bite' ? 1 + Math.sin(t * 22) * 0.35 : 1;
      ctx.fillStyle = sim.owned.glow ? P.gold : '#FF8A5C';
      ctx.beginPath(); ctx.arc(lx, ly, 13 * pulse, 0, 6.29); ctx.fill();
      ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(lx - 4, ly - 4, 4, 0, 6.29); ctx.fill();
      // Depth readout beside the lure.
      ctx.fillStyle = 'rgba(8,19,31,0.78)';
      rr(ctx, lx - 152, ly - 20, 128, 40, 10); ctx.fill();
      text(ctx, sim.depth.toFixed(0) + 'm deep', lx - 88, ly + 7,
        '800 22px system-ui, sans-serif', P.foam, 'center');
      // A shadow circling the lure.
      var sp = root.SALTLINE_SIM.speciesAtDepth(sim.depth);
      ctx.save();
      ctx.translate(lx + 96 + Math.sin(t * 1.3) * 30, ly + 18);
      ctx.globalAlpha = 0.5;
      drawFish(ctx, sp.hero ? 240 : 150, sp, t);
      ctx.restore();
    }

    if (sim.phase === 'fight' || sim.phase === 'landed' || sim.phase === 'lost') {
      var sp2 = sim.hooked || sim.lastCatch;
      if (sp2) {
        var closeness = 1 - sim.lineOut / C.fightStartLine;
        var fx = 960 - closeness * 470;
        var breach = sp2.hero
          ? 0.55 + 0.45 * Math.sin(t * 2.1) + (sim.surging ? 0.35 : 0)
          : 0.25 + 0.2 * Math.sin(t * 2.6);
        var fy = HORIZON + 210 - breach * 190 + closeness * 120;
        var len = sp2.hero ? 560 : 330;
        foamCrown(ctx, fx, HORIZON + 96 + closeness * 90, sp2.hero ? 1 : 0.55, t);
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(-0.62 + Math.sin(t * 2.1) * 0.09); // half-breach, nose up
        drawFish(ctx, len, sp2, t);
        ctx.restore();
        // Line to the jaw.
        var jawX = fx + Math.cos(-0.62) * len * 0.5;
        var jawY = fy + Math.sin(-0.62) * len * 0.5;
        drawLine(ctx, rodTip, { x: jawX, y: jawY }, sim.tension > 60 ? -8 : 34);
      }
    }

    // Title + clock, top-left over bright sky (dark ink for contrast).
    text(ctx, 'LAST LIGHT', 36, 78, '900 64px system-ui, sans-serif', P.ink);
    text(ctx, 'THE SALTLINE', 38, 122, '800 34px system-ui, sans-serif', '#0B4F6C');
    text(ctx, 'Land the silver tarpon before the light dies.', 38, 156,
      '600 23px system-ui, sans-serif', 'rgba(6,40,61,0.85)');

    // Tension bar: 420x22, top-centre of the playfield.
    if (sim.phase === 'fight') {
      var cap = sim.tensionCap();
      var bx = (PLAY_W - 420) / 2, by = 44;
      ctx.fillStyle = 'rgba(8,19,31,0.82)';
      rr(ctx, bx - 16, by - 34, 452, 86, 14); ctx.fill();
      text(ctx, sim.surging ? 'SURGE — EASE OFF!' : 'LINE TENSION',
        PLAY_W / 2, by - 8, '900 24px system-ui, sans-serif',
        sim.surging ? P.danger : P.foam, 'center');
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      rr(ctx, bx, by, 420, 22, 11); ctx.fill();
      var tw = 420 * Math.min(1, sim.tension / cap);
      ctx.fillStyle = sim.tension / cap > 0.82 ? P.danger :
        sim.tension / cap > 0.55 ? P.gold : '#3ED97E';
      if (tw > 4) { rr(ctx, bx, by, tw, 22, 11); ctx.fill(); }
      text(ctx, sim.lineOut.toFixed(1) + 'm of line out — net at ' +
        sim.landingRadius().toFixed(1) + 'm', PLAY_W / 2, by + 46,
        '700 20px system-ui, sans-serif', P.muted, 'center');
    }

    // Cast charge.
    if (sim.phase === 'charge') {
      var px = 420, pw = 520;
      ctx.fillStyle = 'rgba(8,19,31,0.82)';
      rr(ctx, px - 16, 196, pw + 32, 92, 14); ctx.fill();
      text(ctx, 'CAST POWER — release to drop the lure at ' +
        ((sim.power / 100) * C.maxDepth).toFixed(0) + 'm', px + pw / 2, 228,
        '800 23px system-ui, sans-serif', P.foam, 'center');
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      rr(ctx, px, 242, pw, 24, 12); ctx.fill();
      ctx.fillStyle = sim.power > 70 ? P.gold : '#3ED97E';
      if (sim.power > 1) { rr(ctx, px, 242, pw * sim.power / 100, 24, 12); ctx.fill(); }
      // Tarpon zone marker on the power bar (24-34m of 34m).
      ctx.fillStyle = P.foam;
      ctx.fillRect(px + pw * (24 / 34), 238, 3, 32);
      text(ctx, 'TARPON', px + pw * (29 / 34), 292,
        '800 17px system-ui, sans-serif', P.gold, 'center');
    }

    if (sim.phase === 'bite') {
      ctx.fillStyle = 'rgba(255,77,77,0.94)';
      rr(ctx, PLAY_W / 2 - 300, 150, 600, 104, 20); ctx.fill();
      text(ctx, 'HOOK NOW!', PLAY_W / 2, 226, '900 72px system-ui, sans-serif',
        '#FFFFFF', 'center');
    }

    if (sim.phase === 'landed' && sim.lastCatch) {
      ctx.fillStyle = 'rgba(8,19,31,0.88)';
      rr(ctx, PLAY_W / 2 - 330, 170, 660, 150, 22); ctx.fill();
      text(ctx, sim.lastCatch.name.toUpperCase() + '  +$' + sim.lastCatch.value,
        PLAY_W / 2, 238, '900 56px system-ui, sans-serif', P.gold, 'center');
      text(ctx, 'DAY VALUE $' + sim.dayValue + ' / $' + C.quota +
        '   ·   CATCH ' + sim.catches, PLAY_W / 2, 288,
        '800 30px system-ui, sans-serif', P.foam, 'center');
    }
    if (sim.phase === 'lost') {
      ctx.fillStyle = 'rgba(8,19,31,0.88)';
      rr(ctx, PLAY_W / 2 - 330, 170, 660, 110, 22); ctx.fill();
      text(ctx, sim.message, PLAY_W / 2, 240, '800 32px system-ui, sans-serif',
        P.danger, 'center');
    }

    if (sim.phase === 'end') {
      ctx.fillStyle = 'rgba(8,19,31,0.78)';
      ctx.fillRect(0, 0, PLAY_W, C.height);
      text(ctx, sim.won ? 'THE DAY WAS WORTH IT' : 'THE LIGHT DIED FIRST',
        PLAY_W / 2, 330, '900 74px system-ui, sans-serif',
        sim.won ? P.gold : P.foam, 'center');
      text(ctx, 'DAY VALUE  $' + sim.dayValue + '  /  $' + C.quota,
        PLAY_W / 2, 420, '900 58px system-ui, sans-serif', P.foam, 'center');
      text(ctx, sim.catches + ' fish landed' +
        (sim.quotaMetAt ? ' · quota met at ' + sim.quotaMetAt : '') +
        ' · press R to fish another evening',
        PLAY_W / 2, 478, '700 27px system-ui, sans-serif', P.muted, 'center');
    }

    // Message bar, bottom of the playfield.
    if (sim.phase !== 'end') {
      ctx.fillStyle = 'rgba(8,19,31,0.82)';
      rr(ctx, 28, C.height - 72, PLAY_W - 56, 52, 14); ctx.fill();
      text(ctx, sim.message, PLAY_W / 2, C.height - 37,
        '700 25px system-ui, sans-serif', P.foam, 'center');
    }
  }

  function drawSidebar(ctx, sim) {
    var x = PLAY_W;
    ctx.fillStyle = P.panel;
    ctx.fillRect(x, 0, C.sidebarW, C.height);
    ctx.fillStyle = P.panelEdge;
    ctx.fillRect(x, 0, 3, C.height);
    var cx = x + C.sidebarW / 2;

    // Clock.
    text(ctx, sim.clock(), cx, 74, '900 58px system-ui, sans-serif', P.foam, 'center');
    text(ctx, 'light dies 19:00', cx, 104, '600 18px system-ui, sans-serif', P.muted, 'center');

    // KPI block: DAY VALUE / CATCH / CASH, readable at thumbnail size.
    text(ctx, 'DAY VALUE', cx, 152, '800 21px system-ui, sans-serif', P.muted, 'center');
    text(ctx, '$' + sim.dayValue, cx, 214, '900 72px system-ui, sans-serif',
      sim.dayValue >= C.quota ? '#3ED97E' : P.gold, 'center');
    text(ctx, 'quota $' + C.quota, cx, 244, '700 20px system-ui, sans-serif', P.muted, 'center');
    ctx.fillStyle = 'rgba(255,255,255,0.15)';
    rr(ctx, x + 24, 258, C.sidebarW - 48, 14, 7); ctx.fill();
    ctx.fillStyle = sim.dayValue >= C.quota ? '#3ED97E' : P.gold;
    var pw = (C.sidebarW - 48) * Math.min(1, sim.dayValue / C.quota);
    if (pw > 4) { rr(ctx, x + 24, 258, pw, 14, 7); ctx.fill(); }

    text(ctx, 'CATCH', x + 62, 316, '800 20px system-ui, sans-serif', P.muted, 'center');
    text(ctx, 'CASH', x + C.sidebarW - 62, 316, '800 20px system-ui, sans-serif', P.muted, 'center');
    text(ctx, String(sim.catches), x + 62, 372, '900 56px system-ui, sans-serif', P.foam, 'center');
    text(ctx, '$' + sim.cash, x + C.sidebarW - 62, 372, '900 40px system-ui, sans-serif', P.foam, 'center');

    // Tabs.
    var tabs = [['log', 'LOG  [L]'], ['shop', 'SHOP  [Tab]']];
    tabs.forEach(function (tab, i) {
      var tx = x + 14 + i * ((C.sidebarW - 28) / 2);
      var tw = (C.sidebarW - 28) / 2 - 4;
      ctx.fillStyle = sim.tab === tab[0] ? P.gold : 'rgba(255,255,255,0.1)';
      rr(ctx, tx, 396, tw, 40, 10); ctx.fill();
      text(ctx, tab[1], tx + tw / 2, 422, '800 16px system-ui, sans-serif',
        sim.tab === tab[0] ? P.ink : P.muted, 'center');
    });

    if (sim.tab === 'log') {
      if (!sim.log.length) {
        text(ctx, 'Nothing landed yet.', cx, 492, '600 19px system-ui, sans-serif', P.muted, 'center');
        text(ctx, 'Deep water pays.', cx, 522, '600 19px system-ui, sans-serif', P.muted, 'center');
      }
      var rows = sim.log.slice(-9);
      rows.forEach(function (entry, i) {
        var y = 482 + i * 42;
        text(ctx, entry.clock, x + 20, y, '600 17px system-ui, sans-serif', P.muted);
        text(ctx, entry.name.split(' ').pop(), x + 76, y,
          '700 19px system-ui, sans-serif', P.foam);
        text(ctx, '$' + entry.value, x + C.sidebarW - 18, y,
          '800 19px system-ui, sans-serif', P.gold, 'right');
      });
    } else {
      C.shop.forEach(function (item, i) {
        var y = 450 + i * 108;
        var owned = sim.owned[item.id];
        var afford = sim.cash >= item.price;
        ctx.fillStyle = owned ? 'rgba(62,217,126,0.16)' : 'rgba(255,255,255,0.07)';
        rr(ctx, x + 14, y, C.sidebarW - 28, 96, 12); ctx.fill();
        text(ctx, item.name, x + 28, y + 34, '800 21px system-ui, sans-serif', P.foam);
        text(ctx, item.blurb, x + 28, y + 62, '600 17px system-ui, sans-serif', P.muted);
        text(ctx, owned ? 'RIGGED ✓' : '[' + (i + 1) + ']  $' + item.price,
          x + 28, y + 90, '900 22px system-ui, sans-serif',
          owned ? '#3ED97E' : afford ? P.gold : P.danger);
      });
    }

    // Controls footer.
    var lines = ['HOLD release — cast', 'SPACE — hook / reel', 'A / D — work lure depth',
      'Tab shop · L log · R restart'];
    lines.forEach(function (line, i) {
      text(ctx, line, cx, C.height - 108 + i * 27,
        '600 16px system-ui, sans-serif', P.muted, 'center');
    });
  }

  root.SALTLINE_RENDER = {
    draw: function (ctx, sim, t) {
      ctx.clearRect(0, 0, C.width, C.height);
      drawPlayfield(ctx, sim, t);
      drawSidebar(ctx, sim);
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
