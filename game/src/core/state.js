// state.js — the single game-state object for The Keeper's Night. Every flag, lock,
// inventory slot and counter lives here; no module keeps game state anywhere else.

import { deriveCodes, DEFAULT_SEED, RING_START } from '../systems/seededCodes.js';
import { createSession } from '../systems/medals.js';

export const ROOM_WIDTH = 1280;
export const ROOM_HEIGHT = 720;
export const INVENTORY_SLOTS = 8;

// One run of one night. `seed` deals the codes and clues (seededCodes.js);
// `session` carries medals and wins across Play Again nights, in memory only.
export function createState(seed = DEFAULT_SEED, session = null) {
  const codes = deriveCodes(seed);
  return {
    seed: codes.seed,
    codes,                     // this night's lock codes + clue numbers, one source
    session: session || createSession(codes.seed),
    mode: 'explore',           // explore | inspect | dial | hint | win
    overlay: null,             // which inspect panel / lock dial is open, by id
    startedAt: 0,              // ms timestamp of the first frame (set by main)
    elapsedMs: 0,              // fixed-step clock, advanced by the logic loop
    frame: 0,                  // logic frame counter; drives seeded flicker
    locks: {
      drawer: { open: false, attempts: 0, digits: [0, 0, 0] },        // Lock 1, rotary dial
      hornBox: { coverOpen: false, open: false, attempts: 0, entry: '' }, // Lock 2, keypad
      rings: { open: false, attempts: 0, notches: [...RING_START] },        // Lock 3, coloured rings
    },
    inventory: [],             // item ids, in pickup order, at most INVENTORY_SLOTS
    selectedItem: null,        // item id armed for "use on target", or null
    opened: {},                // hotspot id -> true once its contents were taken
    seen: {},                  // clue id -> true once examined up close
    hintsShown: 0,
    hintText: '',
    oil: 68,                   // lamp oil percent; drains, gusts drink faster
    tide: 15,                  // percent toward high tide; caps the grade at 100
    gustStrength: 0,           // current seeded gust, 0..1 (set by the logic loop)
    gustIndex: -1,             // last gust announced, so wind sounds once per gust
    oilWarned: 0,              // highest low-oil warning already shown (0, 1, 2)
    beacon: { oiled: false, lit: false }, // pedestal lamp: oil, then matches
    mirror: { steps: 0, locked: false, aligned: false }, // wall mirror tilt; gate before the chain
    valve: { needle: 0, holding: false, tuned: false }, // optional pressure valve by the crate
    lenses: { home: ['white', 'green', 'red'], placed: [null, null, null], sorted: false, drag: null }, // optional lens tray
    breakers: { toggles: [false, false, false, false], set: false }, // optional tide-pattern switches
    hornLastMs: 0,             // when Old Bell last began sounding (elapsedMs)
    journalTab: 'clues',       // journal overlay view: clues | graph | medals
    message: 'The Halden Light is dark and the storm has jammed the door. Find a way to signal.',
    messageUntil: 0,
    hoverId: null,
    focusIndex: -1,            // keyboard focus over hotspots, -1 = none
    shakeUntil: 0,             // wrong-code shake deadline (elapsedMs)
    swing: {},                 // hotspot id -> 0..1 door/drawer swing progress
    condensation: 0,           // window mist wiped away, 0..1; reveals Ansel's writing
    lastProgressMs: 0,         // elapsedMs of last progress; Moth sleeps when idle
    win: false,
    frozen: false,             // screenshot staging freezes the clock
    shotName: null,            // which ?shot= staging is shown, null in normal play
  };
}

export function say(state, text, holdMs = 5200) {
  state.message = text;
  state.messageUntil = state.elapsedMs + holdMs;
}
