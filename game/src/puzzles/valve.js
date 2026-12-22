// valve.js — mechanic 8 (optional): the pressure valve on the crate front.
// Hold the lever (mouse or Space) to raise the needle; release inside the
// green band to tune it and refill the lamp oil to full, once. Release
// outside and the needle drops with a hiss; no progress is ever lost.

export const VALVE_BAND = [62, 82]; // green band, needle percent
export const VALVE_RISE_PER_SEC = 52;
export const VALVE_FALL_PER_SEC = 130;
export const VALVE_GAUGE = { x: 848, y: 604, r: 23 }; // on the crate front
export const VALVE_LEVER = { x: 888, y: 604 };         // lever pivot beside it

// Advance the needle: rises while held, falls fast when let go. Pure step.
export function stepValve(state, dtMs) {
  const valve = state.valve;
  if (valve.tuned) { valve.needle = (VALVE_BAND[0] + VALVE_BAND[1]) / 2; return valve.needle; }
  const rate = valve.holding ? VALVE_RISE_PER_SEC : -VALVE_FALL_PER_SEC;
  valve.needle = Math.max(0, Math.min(100, valve.needle + (rate * dtMs) / 1000));
  return valve.needle;
}

// Begin holding the lever; false when already tuned (nothing left to win).
export function holdValve(state) {
  if (state.valve.tuned) return false;
  state.valve.holding = true;
  return true;
}

// Let go: 'tuned' inside the band, 'miss' outside, 'idle' if not holding.
export function releaseValve(state) {
  const valve = state.valve;
  if (!valve.holding) return 'idle';
  valve.holding = false;
  if (valve.needle >= VALVE_BAND[0] && valve.needle <= VALVE_BAND[1]) {
    valve.tuned = true;
    return 'tuned';
  }
  valve.needle = 0;
  return 'miss';
}
