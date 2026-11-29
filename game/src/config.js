// Ember Clash — shared constants: arena, fighters, and the move table.
// One job: every number the rest of the game agrees on lives here.
export const VIEW = { width: 1280, height: 720 };
export const ARENA = { floorY: 600, left: 70, right: 1210, gravity: 2400 };
export const ROUND = { time: 60, winsToTake: 2, introSeconds: 1.1, endSeconds: 1.6 };

export const MOVES = {
  jab:     { startup: 4,  active: 3,  recover: 9,  range: 78,  damage: 5,  hitstun: 14, blockstun: 6,  knock: 120,  lift: 0,   name: 'Jab' },
  heavy:   { startup: 12, active: 4,  recover: 20, range: 104, damage: 11, hitstun: 22, blockstun: 10, knock: 320, lift: 0,   name: 'Heavy' },
  special: { startup: 14, active: 2,  recover: 24, range: 0,   damage: 8,  hitstun: 18, blockstun: 8,  knock: 200, lift: 0,   name: 'Ember Bolt', cooldown: 2.4 },
};

// Fighters are original characters. Ember is the bulky fire brawler: slower,
// harder hits. Gale is the slim wind rogue: quicker, lighter hits, faster dash.
export const FIGHTERS = {
  ember: {
    id: 'ember', name: 'EMBER', title: 'the Fire Brawler',
    skin: '#e8632c', dark: '#8f2f10', light: '#ffb347', accent: '#ffd23e',
    height: 148, width: 52, walk: 300, jump: 980, dash: 720, hp: 100,
    jabDamage: 6, heavyDamage: 12, specialDamage: 9, specialColor: '#ff7a1a',
    specialSpeed: 760, specialName: 'Ember Bolt',
  },
  gale: {
    id: 'gale', name: 'GALE', title: 'the Wind Rogue',
    skin: '#1fa8a0', dark: '#0d4f4b', light: '#7fe7dc', accent: '#b8fff4',
    height: 136, width: 46, walk: 360, jump: 1060, dash: 860, hp: 100,
    jabDamage: 5, heavyDamage: 10, specialDamage: 8, specialColor: '#4fe3d0',
    specialSpeed: 940, specialName: 'Gale Blade',
  },
};

export const PALETTE = {
  skyTop: '#1b1035', skyMid: '#3b1d4e', skyLow: '#7a2e3f',
  sun: '#ffb347', sunCore: '#ffe9a8',
  mountainFar: '#2a1840', mountainNear: '#3d2340',
  floor: '#241a2e', floorTop: '#4a2f45', floorLine: '#ffb347',
  lantern: '#ff9d2e', lanternGlow: 'rgba(255,157,46,0.35)',
  hudBack: 'rgba(10,6,18,0.72)', hudEdge: '#f5e6c8',
  p1: '#ff6a2a', p2: '#2dd4c4',
  text: '#f5e6c8', dim: '#c9a98a',
};
