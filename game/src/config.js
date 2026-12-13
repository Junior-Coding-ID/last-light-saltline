// LAST LIGHT: THE SALTLINE — tuning. One evening, 17:00 to 19:00, compressed
// into 180 seconds. Land the silver tarpon before the light dies and close
// the day at a gross DAY VALUE of $360 or better.
(function (root) {
  'use strict';

  var CONFIG = {
    width: 1600,
    height: 900,
    sidebarW: 240, // right panel: 15% of the frame, never more
    playW: 1360,

    sessionSeconds: 180, // 17:00 -> 19:00
    quota: 360, // DAY VALUE needed to win
    startCash: 40, // pocket money; shop spends cash, never DAY VALUE

    maxDepth: 34, // metres; cast power maps straight onto depth
    chargeSeconds: 1.1, // hold to full power
    biteWindow: 0.9, // seconds to set the hook
    biteDelayMin: 1.6,
    biteDelayMax: 4.2,

    reelRate: 5.5, // metres of line recovered per second while holding
    fightStartLine: 28, // metres out when the hook sets
    landingLine: 2, // at or under this, the fish is in the net
    tensionCap: 100,
    breakHoldSeconds: 0.5, // pinned at the cap this long and the line parts
    surgeEveryMin: 3,
    surgeEveryMax: 4,
    surgeSeconds: 0.9,

    // Depth strata. Where the lure hangs decides what can bite.
    species: [
      { id: 'minnow', name: 'Glass Minnow', value: 8, depthMin: 0, depthMax: 6,
        strength: 0.45, color: '#BFE9F2', belly: '#FFFFFF' },
      { id: 'jack', name: 'Amber Jack', value: 24, depthMin: 6, depthMax: 14,
        strength: 0.7, color: '#F2B25C', belly: '#FFE3B3' },
      { id: 'snapper', name: 'Coral Snapper', value: 38, depthMin: 14, depthMax: 24,
        strength: 0.95, color: '#F27059', belly: '#FFC9B8' },
      { id: 'tarpon', name: 'Silver Tarpon', value: 120, depthMin: 24, depthMax: 34,
        strength: 1.35, color: '#D9E6EC', belly: '#FFFFFF', hero: true }
    ],

    shop: [
      { id: 'braided', name: 'Braided Line', price: 60,
        blurb: 'Tension cap +25%' },
      { id: 'glow', name: 'Glow Lure', price: 45,
        blurb: 'Bite window +0.4s' },
      { id: 'net', name: 'Big Net', price: 80,
        blurb: 'Landing radius +30%' }
    ],

    palette: {
      skyTop: '#7FD4E8', skyMid: '#BDEFF2', horizon: '#FFD98A',
      sun: '#FFF3C4', sunCore: '#FFC857',
      waterTop: '#19A7B8', waterMid: '#0B6E8C', waterDeep: '#06283D',
      foam: '#EAF6FF', silver: '#D9E6EC', gold: '#FFC857',
      danger: '#FF4D4D', panel: '#08131F', panelEdge: '#12314A',
      text: '#F4FAFF', muted: '#8FB4C7', line: '#FFF3C4',
      ink: '#06283D'
    }
  };

  root.SALTLINE_CONFIG = CONFIG;
  if (typeof module !== 'undefined' && module.exports) module.exports = CONFIG;
})(typeof globalThis !== 'undefined' ? globalThis : this);
