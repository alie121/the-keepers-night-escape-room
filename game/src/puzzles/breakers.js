// breakers.js — mechanic 10 (optional): four toggle switches under the
// barometer, labelled Night 1-4. The tide chart's foot carries the target
// pattern as four dots (filled = up, hollow = down). Matching it sets the
// breakers and the lamp flickers brighter for the rest of the night.

export const BREAKER_PATTERN = [true, false, true, true]; // up, down, up, up
export const BREAKER_PANEL = { x: 254, y: 200, w: 108, h: 104 };
export const BREAKER_X = [272, 296, 320, 344]; // toggle centres, Night 1-4
export const BREAKER_Y = 252;

// Flip one toggle; returns whether the pattern now matches.
export function toggleBreaker(state, index) {
  state.breakers.toggles[index] = !state.breakers.toggles[index];
  state.breakers.set = breakersCorrect(state);
  return state.breakers.set;
}

// True when the four toggles match the tide-chart dots.
export function breakersCorrect(state) {
  return state.breakers.toggles.every((up, i) => up === BREAKER_PATTERN[i]);
}

// Which toggle a point belongs to (0-3), or -1.
export function breakerAt(x, y) {
  if (y < BREAKER_PANEL.y || y > BREAKER_PANEL.y + BREAKER_PANEL.h) return -1;
  let best = -1;
  let bestDist = 15;
  BREAKER_X.forEach((cx, i) => {
    const dist = Math.abs(x - cx);
    if (dist < bestDist) { bestDist = dist; best = i; }
  });
  return best;
}
