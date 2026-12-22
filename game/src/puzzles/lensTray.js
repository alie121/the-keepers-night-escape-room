// lensTray.js — mechanic 9 (optional): three coloured lenses in a tray
// beside the ring pedestal. Drag them into the order slots in the order the
// logbook gives — as Old Bell rings: long, short, bell (red, white, green).
// A wrong full order snaps every lens back home; the right one sorts them
// and earns a bonus journal entry. It never blocks the win.

export const LENS_ORDER = ['red', 'white', 'green'];
export const LENS_COLOURS = { red: '#c8402e', white: '#f2ead8', green: '#2e8b57' };
export const LENS_TRAY = { x: 400, y: 414, w: 132, h: 82 };
export const LENS_HOME_Y = 436;
export const LENS_SLOT_Y = 472;
export const LENS_SLOT_X = [432, 466, 500];
export const LENS_RADIUS = 15;

// The lens under a point, as {zone: 'home'|'slot', index, colour}, or null.
export function lensAt(state, x, y) {
  const zones = [['home', state.lenses.home, LENS_HOME_Y], ['slot', state.lenses.placed, LENS_SLOT_Y]];
  for (const [zone, row, cy] of zones) {
    for (let i = 0; i < 3; i++) {
      if (row[i] && Math.hypot(x - LENS_SLOT_X[i], y - cy) <= LENS_RADIUS + 4) {
        return { zone, index: i, colour: row[i] };
      }
    }
  }
  return null;
}

// True when the order slots read red, white, green.
export function lensesCorrect(state) {
  return state.lenses.placed.every((colour, i) => colour === LENS_ORDER[i]);
}

// Drop the dragged lens at a point: 'sorted', 'snapback', 'placed',
// 'returned' or 'none'. A wrong full order sends every lens home.
export function dropLens(state, drag, x, y) {
  const lenses = state.lenses;
  const from = drag.zone === 'home' ? lenses.home : lenses.placed;
  let zone = null;
  let index = -1;
  let best = 30;
  [['home', LENS_HOME_Y], ['slot', LENS_SLOT_Y]].forEach(([name, cy]) => {
    LENS_SLOT_X.forEach((cx, i) => {
      const dist = Math.hypot(x - cx, y - cy);
      if (dist < best) { best = dist; zone = name; index = i; }
    });
  });
  if (!zone) return 'none';
  const to = zone === 'home' ? lenses.home : lenses.placed;
  if (to[index] && !(zone === drag.zone && index === drag.index)) return 'none';
  from[drag.index] = null;
  to[index] = drag.colour;
  if (lenses.placed.every(Boolean)) {
    if (lensesCorrect(state)) {
      lenses.sorted = true;
      return 'sorted';
    }
    lenses.home = [...lenses.placed];
    lenses.placed = [null, null, null];
    return 'snapback';
  }
  return zone === 'slot' ? 'placed' : 'returned';
}
