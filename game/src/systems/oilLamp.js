// oilLamp.js — lamp oil and light radius: the hanging lamp burns oil, faster in a
// gust; the glow, the flame and the faint pencil tick all follow the gauge. The oil
// can on the crate refills it. Low oil dims the room but never blacks it out.

export const OIL_START = 68;          // percent at the first frame
export const OIL_MAX = 100;
export const OIL_DRAIN_PER_SEC = 0.13; // a full lamp lasts about thirteen minutes
export const OIL_GUST_MULTIPLIER = 3.2; // gusts make the flame gutter and drink
export const OIL_REFILL = 48;          // one pour from the can
export const OIL_LOW = 25;             // warning threshold
export const OIL_CRITICAL = 10;

// Advance the oil gauge. Pure arithmetic on state; returns the new level.
export function drainOil(state, dtMs, gustStrength = 0) {
  const rate = OIL_DRAIN_PER_SEC * (1 + gustStrength * (OIL_GUST_MULTIPLIER - 1));
  state.oil = Math.max(0, state.oil - (rate * dtMs) / 1000);
  return state.oil;
}

// Pour from the can. Returns how much actually went in (0 when already full).
export function refillOil(state) {
  const before = state.oil;
  state.oil = Math.min(OIL_MAX, state.oil + OIL_REFILL);
  return state.oil - before;
}

// Light level 0.38..1 for the glow mask and flame: even a dry lamp keeps a
// readable ember, so the room is never murky-black and the game never stalls.
export function lightLevel(oil) {
  return 0.38 + 0.62 * Math.min(1, Math.max(0, oil) / 70);
}

// How plain the faint pencil tick reads: full above OIL_LOW, faint below it.
export function clueVisibility(oil) {
  return oil >= OIL_LOW ? 1 : 0.45 + 0.55 * (oil / OIL_LOW);
}
