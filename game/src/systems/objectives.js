// objectives.js — the objective tracker: one current goal, always on screen,
// derived from lock, beacon and inventory state. It teaches the final order —
// rings, then oil, then light, then the chain — without ever blocking a player
// who oils or lights the pedestal early.

import { ringsCorrect } from '../puzzles/locks.js';

export const OBJECTIVE_STAGES = [
  'drawer', 'hornCover', 'hornCode', 'rings',
  'oilBeacon', 'lightBeacon', 'mirror', 'chain', 'done',
];

// The next thing the player needs, from state alone. Pure: unit-tested.
export function objectiveStage(state) {
  if (state.win) return 'done';
  if (!state.locks.drawer.open) return 'drawer';
  if (!state.locks.hornBox.coverOpen) return 'hornCover';
  if (!state.locks.hornBox.open) return 'hornCode';
  if (!ringsCorrect(state)) return 'rings';
  if (!state.beacon.oiled) return 'oilBeacon';
  if (!state.beacon.lit) return 'lightBeacon';
  if (!state.mirror.aligned) return 'mirror';
  return 'chain';
}

const OBJECTIVE_TEXT = {
  drawer: 'Find the drawer code hidden on the back wall',
  hornCover: 'Unlock the fog-horn box cover with the cabinet key',
  hornCode: 'Open Old Bell: the note gives order, the card counts',
  rings: 'Set the hatch rings from the signal card',
  oilBeacon: 'Oil the pedestal lamp with the can from the crate',
  lightBeacon: 'Light the pedestal lamp with the matches',
  mirror: 'Tilt the brass mirror until its beam strikes the sensor plate',
  chain: 'Pull the chain — send the signal out',
  done: 'The Halden Light turns again',
};

export function objectiveText(state) {
  return OBJECTIVE_TEXT[objectiveStage(state)];
}

// Why a chain pull cannot work yet, or null when it can. Wrong order is
// explained, never punished and never a dead end.
export function chainBlocker(state) {
  if (!state.locks.hornBox.open) return 'Old Bell\'s box is still shut. The signal card decides the rings.';
  if (!ringsCorrect(state)) return 'The chain rattles. The rings are not set right.';
  if (!state.beacon.oiled) return 'The rings hold, but the pedestal lamp is dry. Oil it first.';
  if (!state.beacon.lit) return 'The rings hold and the lamp is oiled — but unlit. Strike a match.';
  if (!state.mirror.aligned) return 'The beacon burns, but the mirror throws its light wide of the plate.';
  return null;
}

// Short form for the on-screen plaque: fits left of every overlay panel, so
// the objective stays visible in explore, inspect and dial modes alike.
const OBJECTIVE_SHORT = {
  drawer: 'Find the drawer code',
  hornCover: 'Unlock the horn cover',
  hornCode: 'Open Old Bell',
  rings: 'Set the hatch rings',
  oilBeacon: 'Oil the pedestal lamp',
  lightBeacon: 'Light the pedestal lamp',
  mirror: 'Align the mirror',
  chain: 'Pull the chain',
  done: 'Signal out',
};

export function objectiveShort(state) {
  return OBJECTIVE_SHORT[objectiveStage(state)];
}
