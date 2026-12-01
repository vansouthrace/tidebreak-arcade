// Tidebreak world: the river, the skiff, the orbs, the rocks and the mines.
// Pure simulation — no drawing, no sound here; it reports what happened as
// events so main.js can play sounds and render can paint the result.

import { VIEW, RIVER, SKIFF, PLAYER, ORB, HAZARD, WAVES, makeRng } from './config.js';

export function createWorld(seed = 20261201) {
  const world = {
    rng: makeRng(seed),
    time: 0,
    state: 'title', // title | playing | paused | over
    skiff: { x: SKIFF.startX, y: SKIFF.startY, tilt: 0 },
    orbs: [],
    hazards: [],
    particles: [],
    popups: [],
    score: 0,
    best: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    lives: PLAYER.lives,
    wave: 1,
    orbsCollected: 0,
    orbsThisWave: 0,
    flow: WAVES.baseFlow,
    spawnTimer: 0.6,
    invulnerableTimer: 0,
    bannerTimer: 0,
    bannerText: '',
    shake: 0,
    // Events drained by main.js each frame: { type, ... }.
    events: [],
  };
  try {
    world.best = Number(window.localStorage.getItem('tidebreak-best') || 0) || 0;
  } catch {
    world.best = 0;
  }
  return world;
}

export function startRun(world) {
  world.state = 'playing';
  world.score = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.lives = PLAYER.lives;
  world.wave = 1;
  world.orbsCollected = 0;
  world.orbsThisWave = 0;
  world.flow = WAVES.baseFlow;
  world.orbs = [];
  world.hazards = [];
  world.particles = [];
  world.popups = [];
  world.spawnTimer = 0.5;
  world.invulnerableTimer = 0;
  world.skiff.x = SKIFF.startX;
  world.skiff.y = SKIFF.startY;
  world.skiff.tilt = 0;
  world.bannerTimer = WAVES.bannerSeconds;
  world.bannerText = 'WAVE 1 — RIDE THE CURRENT';
  world.events.push({ type: 'start' });
}

export function flowSpeed(wave) {
  return WAVES.baseFlow + (wave - 1) * WAVES.flowPerWave;
}

export function spawnInterval(wave) {
  return Math.max(
    WAVES.minSpawnInterval,
    WAVES.baseSpawnInterval - (wave - 1) * WAVES.spawnShrinkPerWave,
  );
}

function mineChance(wave) {
  if (wave < WAVES.minesFromWave) return 0;
  return Math.min(
    WAVES.maxMineChance,
    WAVES.mineChanceBase + (wave - WAVES.minesFromWave) * WAVES.mineChancePerWave,
  );
}

function spawnEntity(world) {
  const rng = world.rng;
  const margin = 30;
  const x = RIVER.leftBank + margin + rng() * (RIVER.rightBank - RIVER.leftBank - margin * 2);
  const roll = rng();
  if (roll < 0.52) {
    // A drift-orb: the thing you want. Sometimes in a small chain of three.
    world.orbs.push({ x, y: -24, r: ORB.radius, bob: rng() * Math.PI * 2, kind: 'orb' });
    if (rng() < 0.3) {
      world.orbs.push({
        x: Math.max(RIVER.leftBank + 24, Math.min(RIVER.rightBank - 24, x + (rng() - 0.5) * 130)),
        y: -64,
        r: ORB.radius,
        bob: rng() * Math.PI * 2,
        kind: 'orb',
      });
    }
    return;
  }
  // A hazard: a mine from wave 2 on, otherwise a rock.
  const isMine = rng() < mineChance(world.wave);
  world.hazards.push({
    x,
    y: -36,
    r: isMine ? HAZARD.mineRadius : HAZARD.rockRadius + rng() * 10,
    kind: isMine ? 'mine' : 'rock',
    spin: (rng() - 0.5) * 1.6,
    angle: rng() * Math.PI * 2,
    wobble: rng() * Math.PI * 2,
    nearMissed: false,
  });
}

function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
}

function burst(world, x, y, color, count, speed) {
  // Cap the particle pool so a long run never grows it without bound.
  const room = Math.max(0, 320 - world.particles.length);
  const n = Math.min(count, room);
  for (let i = 0; i < n; i++) {
    const angle = world.rng() * Math.PI * 2;
    const v = speed * (0.4 + world.rng() * 0.8);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v - 30,
      life: 0.5 + world.rng() * 0.4,
      maxLife: 0.9,
      size: 2 + world.rng() * 3,
      color,
    });
  }
}

function collectOrb(world, orb) {
  world.combo += 1;
  world.comboTimer = ORB.comboWindowSeconds;
  world.multiplier = Math.min(
    ORB.maxMultiplier,
    1 + Math.floor(world.combo / ORB.comboStep),
  );
  const points = ORB.points * world.multiplier;
  world.score += points;
  world.orbsCollected += 1;
  world.orbsThisWave += 1;
  burst(world, orb.x, orb.y, '#ffd166', 10, 130);
  addPopup(
    world,
    orb.x,
    orb.y - 18,
    world.multiplier > 1 ? `+${points} x${world.multiplier}` : `+${points}`,
    '#ffd166',
  );
  world.events.push({ type: 'pickup', combo: world.combo, points });
  if (world.orbsThisWave >= WAVES.orbsPerWave) {
    world.wave += 1;
    world.orbsThisWave = 0;
    world.flow = flowSpeed(world.wave);
    world.score += WAVES.waveClearBonus;
    world.bannerTimer = WAVES.bannerSeconds;
    world.bannerText = `WAVE ${world.wave} — FASTER WATER`;
    addPopup(world, VIEW.width / 2, 190, `WAVE BONUS +${WAVES.waveClearBonus}`, '#7df9d0');
    world.events.push({ type: 'waveClear', wave: world.wave });
  }
}

function hitHazard(world, hazard) {
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.multiplier = 1;
  world.invulnerableTimer = PLAYER.invulnerableSeconds;
  world.shake = 14;
  burst(world, world.skiff.x, world.skiff.y, '#ff4d6d', 26, 260);
  burst(world, world.skiff.x, world.skiff.y, '#ffb703', 14, 180);
  world.events.push({ type: 'hit', lives: world.lives, kind: hazard.kind });
  if (world.lives <= 0) {
    world.state = 'over';
    if (world.score > world.best) {
      world.best = world.score;
      try {
        window.localStorage.setItem('tidebreak-best', String(world.best));
      } catch {
        // Best score is a nicety; the run still ends cleanly without it.
      }
    }
    world.events.push({ type: 'gameOver', score: world.score, wave: world.wave });
  }
}

/** Advance the simulation one frame. `steer` is the normalized key vector, `pointer` the mouse target or null. */
export function updateWorld(world, dt, steer, pointer) {
  world.time += dt;
  if (world.state !== 'playing') {
    updateAmbient(world, dt);
    return;
  }

  // --- the skiff: keys steer, the mouse pulls, the current always drags down.
  const skiff = world.skiff;
  const prevX = skiff.x;
  skiff.x += steer.x * SKIFF.speed * dt;
  skiff.y += steer.y * SKIFF.speed * dt;
  if (pointer && pointer.active) {
    skiff.x += (pointer.x - skiff.x) * Math.min(1, SKIFF.mouseEase * dt);
    skiff.y += (pointer.y - skiff.y) * Math.min(1, SKIFF.mouseEase * dt);
  }
  skiff.y += RIVER.currentPush * dt;
  skiff.x = Math.max(RIVER.leftBank + 26, Math.min(RIVER.rightBank - 26, skiff.x));
  skiff.y = Math.max(70, Math.min(VIEW.height - 46, skiff.y));
  skiff.tilt = Math.max(-0.35, Math.min(0.35, (skiff.x - prevX) * 0.02));

  // Wake particles trail the lantern skiff.
  if (world.rng() < 0.6) {
    world.particles.push({
      x: skiff.x + (world.rng() - 0.5) * 26,
      y: skiff.y + 16,
      vx: (world.rng() - 0.5) * 20,
      vy: 60 + world.rng() * 40,
      life: 0.5,
      maxLife: 0.5,
      size: 2 + world.rng() * 2.5,
      color: '#7df9d0',
    });
  }

  // --- spawning: the river keeps sending orbs and hazards downstream.
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) {
    spawnEntity(world);
    world.spawnTimer = spawnInterval(world.wave) * (0.75 + world.rng() * 0.5);
  }

  // --- timers.
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) {
      world.combo = 0;
      world.multiplier = 1;
    }
  }
  if (world.invulnerableTimer > 0) world.invulnerableTimer -= dt;
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 34);

  const flow = world.flow;
  // --- orbs drift down, bob, and get collected.
  for (let i = world.orbs.length - 1; i >= 0; i--) {
    const orb = world.orbs[i];
    orb.y += flow * dt;
    orb.bob += dt * 3;
    const dx = skiff.x - orb.x;
    const dy = skiff.y - orb.y;
    if (dx * dx + dy * dy < (SKIFF.radius + orb.r) * (SKIFF.radius + orb.r)) {
      world.orbs.splice(i, 1);
      collectOrb(world, orb);
      continue;
    }
    if (orb.y > VIEW.height + 30) world.orbs.splice(i, 1);
  }

  // --- hazards drift down, wobble, and either hit, pay a near miss, or pass.
  for (let i = world.hazards.length - 1; i >= 0; i--) {
    const hazard = world.hazards[i];
    hazard.y += flow * dt;
    hazard.angle += hazard.spin * dt;
    hazard.wobble += dt * 2;
    hazard.x += Math.sin(hazard.wobble) * 12 * dt;
    const dx = skiff.x - hazard.x;
    const dy = skiff.y - hazard.y;
    const hitR = SKIFF.radius + hazard.r * 0.82;
    if (dx * dx + dy * dy < hitR * hitR) {
      world.hazards.splice(i, 1);
      if (world.invulnerableTimer <= 0) hitHazard(world, hazard);
      continue;
    }
    // Near miss: it slipped past close beside the skiff without touching.
    if (!hazard.nearMissed && hazard.y > skiff.y + 10 && Math.abs(dx) < HAZARD.nearMissDistance) {
      hazard.nearMissed = true;
      world.score += HAZARD.nearMissPoints;
      addPopup(world, skiff.x, skiff.y - 34, `NEAR MISS +${HAZARD.nearMissPoints}`, '#7df9d0');
      world.events.push({ type: 'nearMiss' });
    }
    if (hazard.y > VIEW.height + 50) world.hazards.splice(i, 1);
  }

  updateAmbient(world, dt);
}

/** Particles and popups keep moving on every screen, even the menus. */
function updateAmbient(world, dt) {
  for (let i = world.particles.length - 1; i >= 0; i--) {
    const p = world.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 40 * dt;
    p.life -= dt;
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.popups.length - 1; i >= 0; i--) {
    const pop = world.popups[i];
    pop.y -= 42 * dt;
    pop.life -= dt;
    if (pop.life <= 0) world.popups.splice(i, 1);
  }
}
