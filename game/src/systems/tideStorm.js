// tideStorm.js — the rising tide and the storm's seeded gusts. The tide gauge, the
// water seeping under the door and the barometer needle all read from here; gusts
// follow a deterministic schedule (seeded by gust number, never per-frame random),
// slanting the rain, swaying the chain and making the lamp drink faster.

import { seeded } from '../scene/paint.js';

export const TIDE_START = 15;           // percent toward high tide
export const TIDE_RISE_PER_SEC = 0.1;   // high tide in about fourteen minutes
export const GUST_FIRST_MS = 26_000;    // first gust, so the room teaches itself first
export const GUST_MIN_GAP_MS = 34_000;
export const GUST_MAX_GAP_MS = 52_000;
export const GUST_DURATION_MS = 6_500;

// When gust number n begins: gaps are seeded, so every run of the same length
// meets the same storm (screenshots and tests stay deterministic).
export function gustStartMs(n) {
  let t = GUST_FIRST_MS;
  for (let i = 0; i < n; i++) {
    t += GUST_MIN_GAP_MS + seeded(700 + i) * (GUST_MAX_GAP_MS - GUST_MIN_GAP_MS);
  }
  return t;
}

// The gust blowing at a moment: {index, strength 0..1} with a smooth envelope,
// or strength 0 between gusts. Pure function of elapsed time.
export function gustAt(elapsedMs) {
  let n = 0;
  while (gustStartMs(n + 1) <= elapsedMs) n += 1;
  const start = gustStartMs(n);
  const into = elapsedMs - start;
  if (into < 0 || into > GUST_DURATION_MS) return { index: n, strength: 0 };
  const phase = into / GUST_DURATION_MS;
  const envelope = Math.sin(phase * Math.PI); // rises, peaks mid-gust, eases off
  const peak = 0.65 + seeded(900 + n) * 0.35;
  return { index: n, strength: envelope * peak };
}

export function riseTide(state, dtMs) {
  state.tide = Math.min(100, state.tide + (TIDE_RISE_PER_SEC * dtMs) / 1000);
  return state.tide;
}

// Storm phase 0..1 for the barometer needle: deepens with the tide and
// shudders while a gust is blowing.
export function stormPhase(state, gustStrength = 0) {
  return Math.min(1, 0.35 + state.tide / 160 + gustStrength * 0.3);
}

export function tideWord(tide) {
  if (tide >= 100) return 'HIGH';
  if (tide >= 70) return 'RISING';
  if (tide >= 28) return 'FLOOD';
  return 'EBB';
}
