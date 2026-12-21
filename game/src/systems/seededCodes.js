// seededCodes.js — replayability: every night seed derives all three lock codes
// AND every clue that states them, from one source, so the tide chart, schedule
// card, signal card, logbook, journal and hints can never disagree. Seed 417 is
// Ansel's designed night (the brief's codes); Play Again advances the seed and
// the room re-deals its numbers. ?seed= in the URL picks a night directly.

export const DEFAULT_SEED = 417;      // Ansel's night: dial 4-1-7, keypad 3-9-2, rings 3-1-4
export const RING_START = [2, 3, 2];  // where the ring markers rest before any turn

const CANONICAL = {
  drawer: [4, 1, 7],
  horn: [3, 9, 2],
  rings: [3, 1, 4],
  tideRows: [[6, 2], [3, 9], [8, 5], [1, 7], [2, 4], [9, 1]], // [tide, hour] per night 1..6
};

// Small deterministic PRNG (mulberry32): same seed, same night, on every machine.
function rngFrom(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (rand, lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));

// A code is degenerate if it is all one digit (111) or a plain run (123, 321):
// the room never deals a code a player could guess without reading a clue.
function degenerate([a, b, c]) {
  return (a === b && b === c)
    || (b === a + 1 && c === b + 1)
    || (b === a - 1 && c === b - 1);
}

// Derive one night's codes and clue data from its seed. Pure: unit-tested
// across seeds for clue/code consistency and degenerate-code rejection.
//   drawer: [night 1-6, tide 0-9, hour 1-9]  — the ticked tide-chart row
//   horn:   [long 2-5, short 2-9, bells 1-4] — the schedule card counts
//   rings:  [red, white, green] each 1-4     — the signal card flash groups
//   tideRows: [tide, hour] for nights 1..6; the ticked row states the dial code
export function deriveCodes(seed) {
  const nightSeed = Number.isFinite(seed) ? Math.abs(Math.floor(seed)) : DEFAULT_SEED;
  if (nightSeed === DEFAULT_SEED) {
    return {
      seed: nightSeed,
      drawer: [...CANONICAL.drawer],
      horn: [...CANONICAL.horn],
      rings: [...CANONICAL.rings],
      tideRows: CANONICAL.tideRows.map((row) => [...row]),
    };
  }
  const rand = rngFrom(nightSeed);
  let drawer;
  do { drawer = [pick(rand, 1, 6), pick(rand, 0, 9), pick(rand, 1, 9)]; } while (degenerate(drawer));
  let horn;
  do { horn = [pick(rand, 2, 5), pick(rand, 2, 9), pick(rand, 1, 4)]; } while (degenerate(horn));
  let rings;
  do {
    rings = [pick(rand, 1, 4), pick(rand, 1, 4), pick(rand, 1, 4)];
  } while (degenerate(rings) || rings.every((n, i) => n === RING_START[i]));
  // The other five chart rows are plausible decoys, never a second ticked answer.
  const tideRows = [];
  for (let night = 1; night <= 6; night++) {
    if (night === drawer[0]) { tideRows.push([drawer[1], drawer[2]]); continue; }
    let row;
    do { row = [pick(rand, 0, 9), pick(rand, 1, 9)]; }
    while (row[0] === drawer[1] && row[1] === drawer[2]);
    tideRows.push(row);
  }
  return { seed: nightSeed, drawer, horn, rings, tideRows };
}

// The next night after a win: one seed on, so Play Again always re-deals.
export function nextSeed(seed) {
  return (Number.isFinite(seed) ? Math.abs(Math.floor(seed)) : DEFAULT_SEED) + 1;
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
export const numberWord = (n) => WORDS[n] ?? String(n);
