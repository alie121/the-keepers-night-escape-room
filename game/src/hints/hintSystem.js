// hintSystem.js — idle hints: 90 s without progress earns a nudge, 180 s names the
// object. Any progress resets the clock, so hints never interrupt a player who is moving.

import { objectiveStage } from '../systems/objectives.js';

export const HINT_LEVEL_1_MS = 90_000;
export const HINT_LEVEL_2_MS = 180_000;

// The next thing the player needs; the objective tracker owns the derivation.
export const nextObjective = objectiveStage;

const HINTS = {
  drawer: [
    'Something on the back wall is out of place.',
    'Examine the tide chart. One row carries a pencil tick: night, tide, hour.',
  ],
  hornCover: [
    'The drawer held more than paper.',
    'Select the cabinet key in your inventory, then click the fog-horn box.',
  ],
  hornCode: [
    'Old Bell keeps count, if you know the order to read it in.',
    'The torn note gives the order; the schedule card beside the horn gives the counts.',
  ],
  rings: [
    'The signal card is a pattern, not a picture.',
    'Count the flashes on the signal card: long for red, short for white, bells for green.',
  ],
  oilBeacon: [
    'The rings hold. The pedestal lamp is still dry.',
    'Take the oil can from the crate, select it, and click the ring pedestal.',
  ],
  lightBeacon: [
    'The pedestal lamp is oiled. It wants a flame.',
    'Select the matches from the drawer and click the ring pedestal.',
  ],
  mirror: [
    'Something on the back wall catches the lamp light.',
    'The brass mirror beside the hatch: read the pencilled note on its frame up close, tilt with the arrow keys, Enter locks it.',
  ],
  chain: [
    'Rings set, beacon lit. The hatch is waiting.',
    'Pull the chain beside the pedestal.',
  ],
  done: ['', ''],
};

export function createHintTimer() {
  return { lastProgressMs: 0, shownFor: {} };
}

// Call on every state change that counts as progress.
export function noteProgress(timer, nowMs) {
  timer.lastProgressMs = nowMs;
  timer.shownFor = {};
}

// Returns {level, text} when a hint falls due, else null. Pure: unit-tested in Node.
export function dueHint(timer, state, nowMs) {
  const objective = nextObjective(state);
  if (objective === 'done') return null;
  const idle = nowMs - timer.lastProgressMs;
  const level = idle >= HINT_LEVEL_2_MS ? 2 : idle >= HINT_LEVEL_1_MS ? 1 : 0;
  if (level === 0 || timer.shownFor[objective] >= level) return null;
  timer.shownFor[objective] = level;
  return { level, text: HINTS[objective][level - 1] };
}

// The hint text for the current objective at a given level (Hint button).
export function hintFor(state, level) {
  return HINTS[nextObjective(state)][level - 1];
}
