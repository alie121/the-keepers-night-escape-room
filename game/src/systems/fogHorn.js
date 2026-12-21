// fogHorn.js — sounding Old Bell: once the fog-horn box is open the player can
// play its signal back, long blasts, short blasts, bells, exactly as this
// night's schedule card counts it (seededCodes.js deals the counts). Purely
// confirmatory, repeatable, with a cooldown so the storm is not drowned out.
// The pattern data is shared by audio, pulses, the cat and tests.

// This night's blast pattern from its horn counts [long, short, bells].
export function hornPattern(codes) {
  const [long, short, bells] = codes.horn;
  return [
    ...Array(long).fill('long'),
    ...Array(short).fill('short'),
    ...Array(bells).fill('bell'),
  ];
}

const BLAST_MS = { long: 720, short: 240, bell: 900 };
const GAP_MS = { long: 260, short: 170, bell: 420 };
export const HORN_COOLDOWN_MS = 4_000; // quiet after the last bell

// Start time of every blast, ms from the first. Pure: unit-tested.
export function hornSchedule(codes) {
  const starts = [];
  let t = 0;
  for (const kind of hornPattern(codes)) {
    starts.push({ kind, atMs: t, durMs: BLAST_MS[kind] });
    t += BLAST_MS[kind] + GAP_MS[kind];
  }
  return starts;
}

export function hornTotalMs(codes) {
  const last = hornSchedule(codes).at(-1);
  return last.atMs + last.durMs;
}

// Can Old Bell sound now? Returns ms of cooldown remaining (0 = ready).
export function hornCooldownLeft(state) {
  if (!state.hornLastMs) return 0;
  const readyAt = state.hornLastMs + hornTotalMs(state.codes) + HORN_COOLDOWN_MS;
  return Math.max(0, readyAt - state.elapsedMs);
}

export function hornSounding(state) {
  return state.hornLastMs > 0 && state.elapsedMs - state.hornLastMs < hornTotalMs(state.codes);
}
