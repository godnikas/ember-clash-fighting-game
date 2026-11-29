// Ember Clash — shared constants and the two fighters' move data.
// A two-player fighting game: Kira the ember fox against Bramble the moss golem.

export const ARENA = {
  width: 1280,
  height: 720,
  groundY: 600,
  leftWall: 60,
  rightWall: 1220,
};

export const MATCH = {
  roundSeconds: 60,
  roundsToWin: 2,
  maxHealth: 150,
  maxMeter: 100,
  walkSpeed: 300,
  jumpSpeed: 760,
  gravity: 2100,
};

export const MOVE = {
  jab: { name: 'Ember Jab', damage: 4, range: 64, startup: 0.07, active: 0.08, recover: 0.16, push: 90, hitstop: 0.05, meter: 8 },
  kick: { name: 'Tail Sweep', damage: 7, range: 96, startup: 0.11, active: 0.09, recover: 0.24, push: 170, hitstop: 0.07, meter: 12 },
  heavy: { name: 'Flame Arc', damage: 12, range: 128, startup: 0.2, active: 0.1, recover: 0.38, push: 300, hitstop: 0.1, meter: 18 },
  special: { name: 'Ember Burst', damage: 18, range: 210, startup: 0.24, active: 0.14, recover: 0.5, push: 420, hitstop: 0.14, meter: -100 },
};


// Bramble's moves share the same shape but different reach, damage and timing:
// a slow bruiser whose heavy hits hardest and whose special is a charging rush.
export const MOVE_BR = {
  jab: { name: 'Stone Jab', damage: 5, range: 70, startup: 0.09, active: 0.08, recover: 0.2, push: 110, hitstop: 0.05, meter: 8 },
  kick: { name: 'Moss Stomp', damage: 8, range: 100, startup: 0.14, active: 0.1, recover: 0.3, push: 200, hitstop: 0.08, meter: 12 },
  heavy: { name: 'Boulder Swing', damage: 14, range: 132, startup: 0.26, active: 0.12, recover: 0.46, push: 340, hitstop: 0.11, meter: 18 },
  special: { name: 'Boulder Rush', damage: 20, range: 260, startup: 0.3, active: 0.2, recover: 0.55, push: 480, hitstop: 0.15, meter: -100 },
};

export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    color: '#ff7a2f',
    dark: '#c24e12',
    light: '#ffc46b',
    accent: '#ffe9a8',
    height: 148,
    width: 62,
    speed: 330,
    jump: 800,
    moves: MOVE,
    blurb: 'Fast paws, faster fire. Her Ember Burst crosses the arena.',
  },
  bramble: {
    id: 'bramble',
    name: 'BRAMBLE',
    title: 'the Moss Golem',
    color: '#5da244',
    dark: '#33591f',
    light: '#a5d67e',
    accent: '#e8f7c9',
    height: 168,
    width: 84,
    speed: 250,
    jump: 680,
    moves: MOVE_BR,
    blurb: 'Slow stone, heavy hands. His Boulder Rush breaks any guard.',
  },
};

/** Deterministic RNG (mulberry32) so screenshot scenes replay exactly. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clamp a number into [lo, hi]. */
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
