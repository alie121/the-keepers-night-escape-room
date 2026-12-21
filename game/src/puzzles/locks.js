// locks.js — three locks, three mechanics: a rotary digit dial, a keypad, and a
// coloured ring dial. Wrong tries are counted and buzzed, never punished.

export const DRAWER_CODE = [4, 1, 7];       // tide chart tick: Night 4 · Tide 1 · Hour 7
export const HORN_CODE = '392';             // schedule: 3 long · 9 short · 2 bells
export const RING_CODE = [3, 1, 4];         // signal card: red 3 · white 1 · green 4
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
  const ok = lock.digits.every((d, i) => d === DRAWER_CODE[i]);
  if (ok) lock.open = true;
  return ok;
}

// Lock 2: keypad entry, at most 3 digits; Enter submits, C clears.
export function pressKeypad(state, key) {
  const lock = state.locks.hornBox;
  if (key === 'C') { lock.entry = ''; return 'cleared'; }
  if (key === 'E') {
    lock.attempts += 1;
    const ok = lock.entry === HORN_CODE;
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
  return state.locks.rings.notches.every((n, i) => n === RING_CODE[i]);
}

// The chain only wins when the rings are set AND the pedestal lamp has been
// oiled and lit, in that order. objectives.chainBlocker explains a refusal.
export function tryChainPull(state) {
  const lock = state.locks.rings;
  lock.attempts += 1;
  const ok = state.locks.hornBox.open && ringsCorrect(state) && state.beacon.oiled && state.beacon.lit;
  if (ok) lock.open = true;
  return ok;
}
