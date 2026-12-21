// fogHorn.js — sounding Old Bell: once the fog-horn box is open the player can
// play its signal back, 3 long blasts, 9 short, 2 bells, exactly as the schedule
// card counts it. Purely confirmatory, repeatable, with a cooldown so the storm
// is not drowned out. The pattern data is shared by audio, pulses and tests.

export const HORN_PATTERN = [
  ...Array(3).fill('long'),
  ...Array(9).fill('short'),
  ...Array(2).fill('bell'),
];

const BLAST_MS = { long: 720, short: 240, bell: 900 };
const GAP_MS = { long: 260, short: 170, bell: 420 };
export const HORN_COOLDOWN_MS = 4_000; // quiet after the last bell

// Start time of every blast, ms from the first. Pure: unit-tested.
export function hornSchedule() {
  const starts = [];
  let t = 0;
  for (const kind of HORN_PATTERN) {
    starts.push({ kind, atMs: t, durMs: BLAST_MS[kind] });
    t += BLAST_MS[kind] + GAP_MS[kind];
  }
  return starts;
}

export const HORN_TOTAL_MS = (() => {
  const last = hornSchedule().at(-1);
  return last.atMs + last.durMs;
})();

// Can Old Bell sound now? Returns ms of cooldown remaining (0 = ready).
export function hornCooldownLeft(state) {
  if (!state.hornLastMs) return 0;
  const readyAt = state.hornLastMs + HORN_TOTAL_MS + HORN_COOLDOWN_MS;
  return Math.max(0, readyAt - state.elapsedMs);
}

export function hornSounding(state) {
  return state.hornLastMs > 0 && state.elapsedMs - state.hornLastMs < HORN_TOTAL_MS;
}
