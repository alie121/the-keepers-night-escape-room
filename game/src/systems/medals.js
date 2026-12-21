// medals.js — keeper medals, shown in the journal's MEDALS tab: small honours
// for how the night was kept. Earned medals persist for the whole session
// (across Play Again nights) in state.session; nothing is stored on disk.

export const SWIFT_MS = 4 * 60_000;   // Swift Keeper: signal out inside four minutes
export const FULL_OIL_MIN = 60;       // Full Oil: win with the lamp at least this full
export const TIDE_BEATEN_MAX = 85;    // Tide Beaten: win before the water turns HIGH

// A fresh session record: survives Play Again, dies with the tab.
export function createSession(firstSeed) {
  return {
    firstSeed,
    wins: 0,
    catClicks: 0,
    secondNight: false,   // won a night whose seed was not the session's first
    earned: {},           // medal id -> true, once earned always shown lit
  };
}

export const MEDALS = [
  { id: 'noHints', title: 'No Hints', condition: 'Send the signal without a single hint.' },
  { id: 'swift', title: 'Swift Keeper', condition: 'Signal out inside four minutes.' },
  { id: 'fullOil', title: 'Full Oil', condition: `Win with the lamp at least ${FULL_OIL_MIN}% full.` },
  { id: 'tideBeaten', title: 'Tide Beaten', condition: 'Win before the tide turns HIGH.' },
  { id: 'catFriend', title: 'Cat Friend', condition: 'Say hello to Moth the cat.' },
  { id: 'secondNight', title: 'Second Night', condition: 'Win a re-dealt night (Play Again, new seed).' },
];

// Is this medal earned by the current state/session, right now? Pure.
function earnedNow(id, state) {
  const session = state.session;
  switch (id) {
    case 'noHints': return state.win && state.hintsShown === 0;
    case 'swift': return state.win && state.elapsedMs <= SWIFT_MS;
    case 'fullOil': return state.win && state.oil >= FULL_OIL_MIN;
    case 'tideBeaten': return state.win && state.tide < TIDE_BEATEN_MAX;
    case 'catFriend': return session.catClicks > 0;
    case 'secondNight': return session.secondNight;
    default: return false;
  }
}

// Fold the current moment into the session record (call on win and on cat
// clicks) so medals stay lit on later nights. Returns newly earned medal ids.
export function recordMedals(state) {
  const fresh = [];
  for (const medal of MEDALS) {
    if (!state.session.earned[medal.id] && earnedNow(medal.id, state)) {
      state.session.earned[medal.id] = true;
      fresh.push(medal.id);
    }
  }
  return fresh;
}

// Every medal with its lit/dim state for the journal. Pure.
export function evaluateMedals(state) {
  return MEDALS.map((medal) => ({
    ...medal,
    earned: Boolean(state.session.earned[medal.id] || earnedNow(medal.id, state)),
  }));
}

export function medalCount(state) {
  return evaluateMedals(state).filter((m) => m.earned).length;
}
