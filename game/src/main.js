// Tidebreak entry point: owns the canvas, the frame loop, and the state
// machine (title -> playing -> paused -> over). The simulation lives in
// world.js, the painting in render.js, the sound in audio.js.

import { Input } from './input.js';
import { createWorld, startRun, updateWorld } from './world.js';
import { render } from './render.js';
import { applyShot } from './shots.js';
import {
  unlockAudio,
  toggleMute,
  playPickup,
  playNearMiss,
  playHit,
  playWaveClear,
  playGameOver,
  playStart,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = new Input(canvas);
const params = new URLSearchParams(window.location.search);
const world = createWorld(Number(params.get('seed') || 20261201));
// Exposed for debugging and automated smoke tests; not part of the game.
window.__tidebreak = { world, input };

// A ?shot= URL stages a frozen screenshot state instead of the title screen.
const staged = applyShot(world, params);

function drainEvents() {
  for (const event of world.events) {
    if (event.type === 'pickup') playPickup(event.combo);
    else if (event.type === 'nearMiss') playNearMiss();
    else if (event.type === 'hit') playHit();
    else if (event.type === 'waveClear') playWaveClear();
    else if (event.type === 'gameOver') playGameOver();
    else if (event.type === 'start') playStart();
  }
  world.events.length = 0;
}

function handleMenus() {
  if (input.wasPressed('m')) toggleMute();
  if (world.state === 'title') {
    if (input.wasPressed('enter', ' ', 'spacebar')) {
      unlockAudio();
      startRun(world);
    }
    return;
  }
  if (world.state === 'playing') {
    if (input.wasPressed('p', 'escape')) world.state = 'paused';
    return;
  }
  if (world.state === 'paused') {
    if (input.wasPressed('p', 'escape', 'enter', ' ')) world.state = 'playing';
    return;
  }
  if (world.state === 'over') {
    if (input.wasPressed('r', 'enter', ' ')) {
      unlockAudio();
      startRun(world);
    }
  }
}

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  handleMenus();
  const steer = input.steerVector();
  const pointer = input.pointerActive && input.pointer
    ? { x: input.pointer.x, y: input.pointer.y, active: true }
    : null;
  // The mouse only steers while a run is live; on menus it would drag the
  // skiff behind the title card.
  updateWorld(world, dt, world.state === 'playing' ? steer : { x: 0, y: 0 }, world.state === 'playing' ? pointer : null);
  drainEvents();
  render(ctx, world);
  input.endFrame();
  requestAnimationFrame(frame);
}

// Clicking the canvas also launches / restarts, via Input's pointerdown.
// Hiding the tab pauses a live run so the river never kills you unseen.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && world.state === 'playing') world.state = 'paused';
});

requestAnimationFrame(frame);
