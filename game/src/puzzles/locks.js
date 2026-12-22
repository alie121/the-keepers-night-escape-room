// locks.js — three locks, three mechanics: a rotary digit dial, a keypad, and a
// coloured ring dial. Wrong tries are counted and buzzed, never punished. The
// codes themselves come from the night seed (systems/seededCodes.js), so the
// locks and the clues that state them are always dealt together.

export const RING_NAMES = ['red', 'white', 'green'];
export const RING_NOTCHES = 4;

// Lock 1: turn one wheel of the rotary dial by +/-1, wrapping 9 -> 0.
export function turnDialWheel(state, wheel, delta) {
  const digits = state.locks.drawer.digits;
  digits[wheel] = (digits[wheel] + delta + 10) % 10;
  return digits[wheel];
}

export function tryDrawer(state) {
  const lock = state.locks.drawer;
  lock.attempts += 1;
  const ok = lock.digits.every((d, i) => d === state.codes.drawer[i]);
  if (ok) lock.open = true;
  return ok;
}

// Lock 2: keypad entry, at most 3 digits; Enter submits, C clears.
export function pressKeypad(state, key) {
  const lock = state.locks.hornBox;
  if (key === 'C') { lock.entry = ''; return 'cleared'; }
  if (key === 'E') {
    lock.attempts += 1;
    const ok = lock.entry === state.codes.horn.join('');
    if (ok) lock.open = true;
    lock.entry = '';
    return ok ? 'open' : 'wrong';
  }
  if (/^[0-9]$/.test(key) && lock.entry.length < 3) lock.entry += key;
  return 'typed';
}

// Lock 3: click a ring to advance its marker one notch (1..4, wrapping).
export function turnRing(state, ring) {
  const notches = state.locks.rings.notches;
  notches[ring] = (notches[ring] % RING_NOTCHES) + 1;
  return notches[ring];
}

export function ringsCorrect(state) {
  return state.locks.rings.notches.every((n, i) => n === state.codes.rings[i]);
}

// The chain only wins when the rings are set, the pedestal lamp has been
// oiled and lit, and the mirror is aligned. chainBlocker explains a refusal.
export function tryChainPull(state) {
  const lock = state.locks.rings;
  lock.attempts += 1;
  const ok = state.locks.hornBox.open && ringsCorrect(state) && state.beacon.oiled && state.beacon.lit && state.mirror.aligned;
  if (ok) lock.open = true;
  return ok;
}
