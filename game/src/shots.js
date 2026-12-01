// Tidebreak screenshot states: ?shot=start | ?shot=play | ?shot=end, with an
// optional &seed=. Each one stages the same game the player plays — real
// renders of the real code, frozen into a readable moment for the dossier.

import { RIVER, SKIFF, ORB, HAZARD } from './config.js';
import { startRun } from './world.js';

/**
 * Stage a screenshot state on a fresh world. Returns true when a ?shot=
 * parameter was present and applied. The world is stepped a few frames so
 * the scene is settled (orbs mid-river, skiff mid-drift) instead of empty.
 */
export function applyShot(world, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = Number(params.get('seed') || 7);
  if (shot === 'start') {
    world.state = 'title';
    stagePlayfield(world, seed, 6, 2);
    return true;
  }
  if (shot === 'play') {
    startRun(world);
    world.score = 1240;
    world.wave = 3;
    world.orbsCollected = 47;
    world.orbsThisWave = 7;
    world.combo = 6;
    world.multiplier = 2;
    world.comboTimer = 2.0;
    world.lives = 2;
    world.bannerTimer = 0;
    stagePlayfield(world, seed, 9, 5);
    settleWorld(world, 26);
    return true;
  }
  if (shot === 'end') {
    startRun(world);
    world.score = 4860;
    world.wave = 6;
    world.orbsCollected = 87;
    world.orbsThisWave = 7;
    world.lives = 0;
    world.best = 4860;
    world.bannerTimer = 0;
    world.state = 'over';
    stagePlayfield(world, seed, 5, 4);
    settleWorld(world, 12);
    return true;
  }
  return false;
}

/** Scatter a believable river: orbs in a loose line, hazards off to the sides. */
function stagePlayfield(world, seed, orbCount, hazardCount) {
  let s = (seed * 2654435761) >>> 0;
  const rnd = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const lane = RIVER.rightBank - RIVER.leftBank;
  for (let i = 0; i < orbCount; i++) {
    world.orbs.push({
      x: RIVER.leftBank + 40 + rnd() * (lane - 80),
      y: 90 + rnd() * 380,
      r: ORB.radius,
      bob: rnd() * Math.PI * 2,
      kind: 'orb',
    });
  }
  // The skiff sits slightly off-centre, lantern lit, mid-drift — placed
  // first so the hazard staging below can keep clear of it.
  world.skiff.x = SKIFF.startX - 60 + rnd() * 40;
  world.skiff.y = 430 + rnd() * 40;
  world.skiff.tilt = -0.12;
  for (let i = 0; i < hazardCount; i++) {
    const isMine = i % 3 === 2;
    let hx = RIVER.leftBank + 50 + rnd() * (lane - 100);
    let hy = 80 + rnd() * 400;
    // Keep hazards clear of the skiff so the shot never reads as a crash.
    if (Math.abs(hy - world.skiff.y) < 70 && Math.abs(hx - world.skiff.x) < 90) {
      hy = Math.max(80, hy - 160);
    }
    world.hazards.push({
      x: hx,
      y: hy,
      r: isMine ? HAZARD.mineRadius : HAZARD.rockRadius + rnd() * 10,
      kind: isMine ? 'mine' : 'rock',
      spin: (rnd() - 0.5) * 1.2,
      angle: rnd() * Math.PI * 2,
      wobble: rnd() * Math.PI * 2,
      nearMissed: true,
    });
  }
}

/** Step the world a few frames at 60fps so motion (bob, glow, sway) settles. */
function settleWorld(world, frames) {
  const frozen = world.state;
  world.state = 'playing';
  const dt = 1 / 60;
  for (let i = 0; i < frames; i++) {
    world.time += dt;
    for (const orb of world.orbs) orb.bob += dt * 3;
  }
  world.state = frozen;
}
