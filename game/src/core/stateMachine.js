// stateMachine.js — one active mode at a time (explore, inspect, dial, hint, win);
// every transition is checked against this table so input routing stays predictable.

const ALLOWED = {
  explore: ['inspect', 'dial', 'hint', 'win'],
  inspect: ['explore', 'dial', 'win'],
  dial: ['explore', 'inspect', 'win'],
  hint: ['explore'],
  win: ['explore'],
};

export function setMode(state, next, overlay = null) {
  if (next !== state.mode && !ALLOWED[state.mode].includes(next)) {
    throw new Error(`illegal mode change ${state.mode} -> ${next}`);
  }
  state.mode = next;
  state.overlay = overlay;
}

export function closeOverlay(state) {
  setMode(state, 'explore', null);
}
