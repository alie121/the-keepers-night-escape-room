// mirror.js — mechanic 7: the brass wall mirror. Arrow keys tilt it in
// steps; Enter locks it. Locked at the pencilled step count, it throws the
// hanging lamp's beam onto the pedestal sensor plate and the chain answers.

export const MIRROR_STEPS = 8;        // tilt positions around the rest notch
export const MIRROR_TARGET_STEPS = 3; // "three clicks sunward from rest"
export const MIRROR_CENTRE = { x: 700, y: 212 }; // on the back wall, by the hatch
export const SENSOR_PLATE = { x: 640, y: 626 };  // brass plate on the pedestal

// Tilt the mirror one step in `dir` (+1 sunward, -1 back), wrapping round.
export function rotateMirror(state, dir) {
  const mirror = state.mirror;
  mirror.steps = (mirror.steps + dir + MIRROR_STEPS) % MIRROR_STEPS;
  mirror.locked = false;
  return mirror.steps;
}

// True when the reflected beam lands on the sensor plate.
export function beamOnPlate(state) {
  return state.mirror.steps === MIRROR_TARGET_STEPS;
}

// Lock the mirror where it stands; aligned only if the beam is on the plate.
export function lockMirror(state) {
  state.mirror.locked = true;
  state.mirror.aligned = beamOnPlate(state);
  return state.mirror.aligned;
}

// Where the reflected beam strikes, for drawing: the plate, or a wall point
// that walks with the tilt so a wrong setting visibly misses.
export function beamTarget(state) {
  if (beamOnPlate(state)) return { ...SENSOR_PLATE };
  const miss = (state.mirror.steps - MIRROR_TARGET_STEPS + MIRROR_STEPS) % MIRROR_STEPS;
  const signed = miss > MIRROR_STEPS / 2 ? miss - MIRROR_STEPS : miss;
  return { x: SENSOR_PLATE.x + signed * 74, y: 470 + Math.abs(signed) * 26 };
}
