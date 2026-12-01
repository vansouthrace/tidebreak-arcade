// Tidebreak sound: every effect is synthesized live with WebAudio, so the
// game ships no audio files and makes no network request.

let ctx = null;
let master = null;
let muted = false;
let droneNodes = null;

function ensureContext() {
  if (ctx) return ctx;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

/** Call from the first user gesture; browsers block audio before one. */
export function unlockAudio() {
  const c = ensureContext();
  if (c && c.state === 'suspended') void c.resume();
  startDrone();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

/** A quiet two-oscillator river drone that runs under the whole game. */
function startDrone() {
  const c = ensureContext();
  if (!c || droneNodes) return;
  const gain = c.createGain();
  gain.gain.value = 0.045;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const oscA = c.createOscillator();
  oscA.type = 'sine';
  oscA.frequency.value = 82.4;
  const oscB = c.createOscillator();
  oscB.type = 'triangle';
  oscB.frequency.value = 123.5;
  const gainB = c.createGain();
  gainB.gain.value = 0.4;
  // A slow LFO breathes the drone's volume so it feels like moving water.
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = c.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain);
  lfoGain.connect(gain.gain);
  oscA.connect(filter);
  oscB.connect(gainB);
  gainB.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  oscA.start();
  oscB.start();
  lfo.start();
  droneNodes = { oscA, oscB, gain, lfo };
}

/** One short synthesized blip: oscillator + gain envelope. */
function blip(freqStart, freqEnd, seconds, type, volume) {
  const c = ensureContext();
  if (!c) return;
  const now = c.currentTime;
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + seconds);
  const gain = c.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain);
  gain.connect(master);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

/** A burst of filtered noise (used for the hit thud). */
function noiseBurst(seconds, volume, cutoff) {
  const c = ensureContext();
  if (!c) return;
  const now = c.currentTime;
  const length = Math.max(1, Math.floor(c.sampleRate * seconds));
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = c.createBufferSource();
  source.buffer = buffer;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const gain = c.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  source.start(now);
}

/** Orb pickup: pitch climbs with the combo so chains sound rewarding. */
export function playPickup(combo) {
  const step = Math.min(combo, 24);
  const base = 520 * Math.pow(1.059463, step);
  blip(base, base * 1.5, 0.14, 'sine', 0.22);
  blip(base * 2, base * 2.4, 0.1, 'triangle', 0.08);
}

/** Near miss: a soft two-note shimmer that says "that was close, well done". */
export function playNearMiss() {
  blip(880, 1320, 0.16, 'sine', 0.12);
  blip(1174, 1760, 0.2, 'sine', 0.07);
}

/** Hitting a rock or mine: low thud plus noise, unmistakable. */
export function playHit() {
  blip(160, 42, 0.32, 'sawtooth', 0.3);
  noiseBurst(0.28, 0.35, 900);
}

/** Wave clear: a quick rising arpeggio. */
export function playWaveClear() {
  [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
    setTimeout(() => blip(freq, freq, 0.16, 'triangle', 0.16), i * 70);
  });
}

/** Game over: three slow descending tones. */
export function playGameOver() {
  [392, 311.1, 233.1].forEach((freq, i) => {
    setTimeout(() => blip(freq, freq * 0.94, 0.42, 'sine', 0.2), i * 220);
  });
}

/** Start jingle: one bright rising note when the run begins. */
export function playStart() {
  blip(330, 660, 0.22, 'triangle', 0.18);
}
