// sfx.js — every sound is synthesised with Web Audio: oscillator clicks, filtered
// noise for rain and wind, a low bell for Old Bell. No audio files, no network.

import { hornSchedule } from '../systems/fogHorn.js';

let ctx = null;
let master = null;
let rainNodes = null;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startRain();
  return ctx;
}

function tone(freq, durMs, type = 'sine', gain = 0.2, slideTo = null, delayMs = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delayMs / 1000;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + durMs / 1000);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + durMs / 1000);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + durMs / 1000 + 0.02);
}

function noiseBurst(durMs, filterFreq, gain = 0.15) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.max(1, (ctx.sampleRate * durMs) / 1000);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + durMs / 1000);
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

// Looping rain: white noise through a low-pass, swelling slowly like wind gusts.
function startRain() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const g = ctx.createGain();
  g.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.05;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
  rainNodes = { src, g };
}

export const sfx = {
  click: () => tone(1400, 45, 'square', 0.05),
  dialDetent: () => { tone(900, 40, 'square', 0.08); noiseBurst(35, 2600, 0.06); },
  keypadBeep: () => tone(1180, 70, 'sine', 0.12),
  pickup: () => { tone(660, 90, 'triangle', 0.16); setTimeout(() => tone(990, 120, 'triangle', 0.14), 70); },
  paper: () => noiseBurst(180, 1800, 0.1),
  unlock: () => { tone(520, 90, 'triangle', 0.18); setTimeout(() => tone(780, 160, 'triangle', 0.18), 90); noiseBurst(90, 3200, 0.08); },
  wrong: () => tone(140, 260, 'sawtooth', 0.14, 110),
  ringTurn: () => { tone(740, 70, 'triangle', 0.14); noiseBurst(50, 2000, 0.05); },
  bell: () => { tone(196, 1600, 'sine', 0.3); tone(294, 1200, 'sine', 0.14); tone(392, 800, 'sine', 0.07); },
  chain: () => { for (let i = 0; i < 5; i++) setTimeout(() => noiseBurst(45, 3400, 0.09), i * 85); },
  thunder: () => noiseBurst(1400, 140, 0.22),
  win: () => { [392, 523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 700, 'triangle', 0.18), i * 170)); },
  refill: () => { for (let i = 0; i < 4; i++) setTimeout(() => tone(300 - i * 35, 130, 'sine', 0.12, 180), i * 140); },
  matchStrike: () => { noiseBurst(220, 4200, 0.16); setTimeout(() => noiseBurst(500, 900, 0.07), 160); },
  beaconLit: () => { tone(523, 420, 'triangle', 0.16); setTimeout(() => tone(784, 620, 'triangle', 0.16), 180); },
  gust: () => noiseBurst(2600, 480, 0.13),
  wipe: () => noiseBurst(320, 750, 0.1),
  hiss: () => noiseBurst(420, 5200, 0.12),
  meow: () => { tone(620, 300, 'triangle', 0.16, 880); setTimeout(() => tone(880, 260, 'triangle', 0.13, 540), 240); },
  purr: () => { for (let i = 0; i < 7; i++) setTimeout(() => tone(52, 110, 'sawtooth', 0.07, 46), i * 130); },
  // Old Bell sounds this night's signal on the shared schedule.
  hornSignal: (codes) => {
    for (const blast of hornSchedule(codes)) {
      if (blast.kind === 'bell') {
        tone(196, blast.durMs, 'sine', 0.26, null, blast.atMs);
        tone(294, blast.durMs * 0.8, 'sine', 0.12, null, blast.atMs);
      } else {
        tone(98, blast.durMs, 'sawtooth', 0.13, 92, blast.atMs);
        tone(147, blast.durMs, 'triangle', 0.16, 140, blast.atMs);
      }
    }
  },
};
