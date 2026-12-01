// Tidebreak tuning: every number that shapes the feel lives here, so the
// rest of the game reads like rules instead of magic constants.

export const VIEW = { width: 960, height: 640 };

export const RIVER = {
  // The banks the skiff must stay between (canvas pixels).
  leftBank: 84,
  rightBank: 876,
  // The current drags the skiff downstream (down the screen) every second.
  currentPush: 46,
};

export const SKIFF = {
  radius: 20,
  // Steering speed in pixels per second.
  speed: 340,
  // How fast the skiff eases toward the mouse pointer.
  mouseEase: 10,
  startX: 480,
  startY: 500,
};

export const PLAYER = {
  lives: 3,
  // Seconds of blinking safety after a hit.
  invulnerableSeconds: 2.2,
};

export const ORB = {
  radius: 13,
  points: 10,
  // Combo: orbs chained inside this window raise the multiplier.
  comboWindowSeconds: 2.5,
  // One multiplier step every this many chained orbs, capped at x5.
  comboStep: 5,
  maxMultiplier: 5,
};

export const HAZARD = {
  rockRadius: 26,
  mineRadius: 20,
  // A rock or mine that slips past within this many pixels pays a bonus.
  nearMissDistance: 62,
  nearMissPoints: 25,
};

export const WAVES = {
  // Orbs collected to finish a wave.
  orbsPerWave: 20,
  waveClearBonus: 100,
  // Base downward speed of the river, plus this per wave.
  baseFlow: 118,
  flowPerWave: 16,
  // Spawn pacing: a new entity every interval seconds (shrinks per wave).
  baseSpawnInterval: 0.95,
  spawnShrinkPerWave: 0.055,
  minSpawnInterval: 0.42,
  // Mines only start appearing from this wave on.
  minesFromWave: 2,
  // Chance an entity is a mine instead of a rock, growing per wave.
  mineChanceBase: 0.12,
  mineChancePerWave: 0.03,
  maxMineChance: 0.34,
  // Seconds the "WAVE N" banner stays on screen.
  bannerSeconds: 1.8,
};

export const COLORS = {
  waterDeep: '#06222b',
  waterMid: '#0a3540',
  waterGlow: '#0e4a56',
  bank: '#0b2f26',
  reed: '#1d6b4a',
  orb: '#ffd166',
  orbCore: '#fff3c4',
  rock: '#5d6b78',
  rockEdge: '#8fa3b0',
  mine: '#3a2b3d',
  mineCore: '#ff4d6d',
  skiffWood: '#c98f4e',
  skiffTrim: '#7a4a21',
  lantern: '#ffb703',
  hudText: '#eafcff',
  hudDim: '#8fd6dd',
};

/** Deterministic RNG (mulberry32) so screenshot states reproduce exactly. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
