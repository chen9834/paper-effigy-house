// Procedural WebAudio horror: a heartbeat that quickens as the thing nears (the heartbeat-echo
// scheme's core sense), a low house drone, wood creaks, and the sting when it is seen vanish.
// No audio files — every sound is synthesized, so the game stays a handful of static files.
let ctx = null;
let master = null;
let heartbeatTimer = 0;
let bpm = 52;
let creakTimer = 6;

export function initAudio() {
  if (ctx) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  // The house drone: two detuned low sines breathing against each other.
  for (const freq of [49, 49.7]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = 0.028;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain);
    lfoGain.connect(g.gain);
    osc.connect(g);
    g.connect(master);
    osc.start();
    lfo.start();
  }
}

function thump(when, gain, freq) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, when);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.55, when + 0.12);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, when);
  g.gain.linearRampToValueAtTime(gain, when + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, when + 0.16);
  osc.connect(g);
  g.connect(master);
  osc.start(when);
  osc.stop(when + 0.2);
}

/** Set the heartbeat rate (40 calm to 150 terrified) and advance its scheduler. */
export function stepHeartbeat(dt, targetBpm) {
  if (!ctx) return;
  bpm += (targetBpm - bpm) * Math.min(1, dt * 2);
  heartbeatTimer -= dt;
  if (heartbeatTimer <= 0) {
    const now = ctx.currentTime + 0.02;
    const vol = 0.12 + Math.max(0, (bpm - 55) / 95) * 0.3;
    thump(now, vol, 58);
    thump(now + 0.16, vol * 0.62, 50);
    heartbeatTimer = 60 / bpm;
  }
  creakTimer -= dt;
  if (creakTimer <= 0) {
    creakTimer = 5 + Math.random() * 9;
    creak();
  }
}

function noiseBurst(dur, filterFreq, gain, type = 'bandpass') {
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start();
}

function creak() {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  const f = 90 + Math.random() * 60;
  osc.frequency.setValueAtTime(f, ctx.currentTime);
  osc.frequency.linearRampToValueAtTime(f * 0.7, ctx.currentTime + 0.4);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 380;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, ctx.currentTime);
  g.gain.linearRampToValueAtTime(0.02, ctx.currentTime + 0.08);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
  osc.connect(filter);
  filter.connect(g);
  g.connect(master);
  osc.start();
  osc.stop(ctx.currentTime + 0.5);
}

/** The sting: a dissonant string cluster when the effigy is seen — or seen vanish. */
export function sting(big = false) {
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const freq of [622, 659, 1244, 1318]) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq * 1.02, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.94, now + (big ? 0.9 : 0.5));
    const g = ctx.createGain();
    g.gain.setValueAtTime(big ? 0.055 : 0.032, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + (big ? 1 : 0.55));
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + 1.05);
  }
  noiseBurst(0.3, 2400, big ? 0.09 : 0.05, 'highpass');
}

export function whisper() {
  if (!ctx) return;
  noiseBurst(0.7, 900, 0.05);
}

export function pickup() {
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const [freq, at] of [[880, 0], [1318, 0.07]]) {
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.05, now + at);
    g.gain.exponentialRampToValueAtTime(0.001, now + at + 0.25);
    osc.connect(g);
    g.connect(master);
    osc.start(now + at);
    osc.stop(now + at + 0.3);
  }
}

/** The sealing bell: inharmonic partials of a temple bell. */
export function sealBell() {
  if (!ctx) return;
  const now = ctx.currentTime;
  for (const [freq, gain, dur] of [[196, 0.16, 2.4], [294, 0.08, 1.6], [392, 0.06, 1.1], [523, 0.03, 0.7]]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.05);
  }
}

/** The yin-wind gust: a swelling filtered-noise breath through the house. */
export function windGust() {
  if (!ctx) return;
  const dur = 3.2;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(320, ctx.currentTime);
  filter.frequency.linearRampToValueAtTime(720, ctx.currentTime + dur * 0.45);
  filter.frequency.linearRampToValueAtTime(260, ctx.currentTime + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, ctx.currentTime);
  g.gain.linearRampToValueAtTime(0.11, ctx.currentTime + dur * 0.4);
  g.gain.linearRampToValueAtTime(0, ctx.currentTime + dur);
  src.connect(filter);
  filter.connect(g);
  g.connect(master);
  src.start();
}

/** Relighting a candle: a soft strike and catch of flame. */
export function relight() {
  if (!ctx) return;
  noiseBurst(0.18, 1800, 0.05, 'highpass');
  const now = ctx.currentTime + 0.05;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.value = 1046;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.03, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  osc.connect(g);
  g.connect(master);
  osc.start(now);
  osc.stop(now + 0.35);
}

export function gateOpen() {
  if (!ctx) return;
  noiseBurst(0.8, 220, 0.12, 'lowpass');
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.setValueAtTime(70, now);
  osc.frequency.linearRampToValueAtTime(45, now + 0.7);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.05, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
  osc.connect(g);
  g.connect(master);
  osc.start(now);
  osc.stop(now + 0.85);
}
