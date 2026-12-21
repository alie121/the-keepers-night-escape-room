// cat.js — Moth, the keeper's cat: a companion who reads the room back to the
// player. She crouches in gusts, startles at Old Bell, watches a dying lamp and
// sleeps when the night is calm and the player is idle. Mood is pure logic over
// state (unit-tested); render.js only draws what this module decides.

import { OIL_LOW } from './oilLamp.js';
import { hornSounding } from './fogHorn.js';

export const CAT_NAME = 'Moth';
export const CAT_SLEEP_IDLE_MS = 45_000;  // calm + idle this long and she sleeps
export const CAT_STARTLE_MS = 2_600;      // ears stay up this long after the horn starts

// What Moth is doing right now. Priority: the horn beats the weather, the
// weather beats the lamp, the lamp beats sleep. Pure: unit-tested.
export function catMood(state) {
  const hornAge = state.hornLastMs > 0 ? state.elapsedMs - state.hornLastMs : Infinity;
  if (hornSounding(state) || hornAge < CAT_STARTLE_MS) return 'startle';
  if (state.gustStrength > 0.25) return 'crouch';
  if (state.oil <= OIL_LOW) return 'lampWatch';
  const idleMs = state.elapsedMs - state.lastProgressMs;
  if (idleMs >= CAT_SLEEP_IDLE_MS && state.tide < 70 && state.gustStrength <= 0.05) return 'sleep';
  return 'idle';
}

// Short original lines for clicking her, rotating; soft nudges, no spoilers
// beyond what the room already says out loud.
export const CAT_LINES = [
  'Moth blinks slowly. The storm does not impress her.',
  'Moth butts your ankle, then looks at the hatch.',
  'A purr like a far-off engine. She trusts you with the lamp.',
  'Moth watches the ring dial the way she watches gulls.',
  'She kneads the rug, unimpressed by locked doors.',
  'Moth yawns at Old Bell. She has heard it all before.',
];

export function catLine(clicks) {
  return CAT_LINES[Math.abs(clicks) % CAT_LINES.length];
}
