// clueGraph.js — the whole clue chain as a directed graph, plus the startup proof
// that the win state is reachable from the start state. Runs in the browser and in tests.

export const CLUE_GRAPH = {
  start: ['tideChart', 'logbook', 'scheduleCard', 'rustyKey', 'sketch', 'barometer', 'clock', 'oilCan'],
  tideChart: ['drawerCode'],              // pencil tick: Night 4 · Tide 1 · Hour 7
  drawerCode: ['drawerOpen'],             // Lock 1, rotary dial 4-1-7
  drawerOpen: ['cabinetKey', 'tornNote', 'matches'],
  tornNote: ['hornOrder'],                // "long blasts first, then short, then bells"
  scheduleCard: ['hornCounts'],           // "3 long · 9 short · 2 bells"
  hornOrder: ['hornCode'],
  hornCounts: ['hornCode'],               // Lock 2 code 3-9-2 needs both clues
  cabinetKey: ['hornCoverOpen'],          // key exposes the keypad
  hornCoverOpen: ['hornBoxOpen'],
  hornCode: ['hornBoxOpen'],
  hornBoxOpen: ['signalCard'],
  signalCard: ['ringOrder'],              // flash counts decode to ring notches
  ringOrder: ['ringsSet'],                // Lock 3, red 3 · white 1 · green 4
  oilCan: ['beaconOiled'],                // can from the crate oils the pedestal lamp
  matches: ['beaconLit'],                 // storm matches from the drawer light it
  beaconOiled: ['beaconLit'],             // a dry wick will not catch: oil first
  ringsSet: ['chainPull'],
  beaconLit: ['chainPull'],               // rings AND a lit beacon, then the chain
  chainPull: ['win'],
  logbook: [],                            // flavour: names the keeper and the goal
  sketch: [],                             // ring colours, top to bottom: red, white, green
  barometer: [],                          // storm lore: the needle never leaves STORM
  clock: [],                              // feedback lore: the tick slows near an opening lock
  rustyKey: [],                           // red herring: fits nothing, blocks nothing
  win: [],
};

// The eight clues the journal records, in the order the room tends to give them up.
// Each id matches a state.seen flag set when the player examines or picks it up.
export const CLUES = [
  { id: 'logbook', title: 'Keeper\'s logbook', text: 'Rings from the signal card; oil and light the pedestal; then the chain.' },
  { id: 'tideChart', title: 'Tide chart tick', text: 'Night 4 · Tide 1 · Hour 7 — night, tide, hour, in that order.' },
  { id: 'sketch', title: 'Framed sketch', text: 'Three tower bands, top to bottom: red, white, green.' },
  { id: 'barometer', title: 'Barometer', text: 'Needle pinned under STORM, on Ansel\'s pencil line.' },
  { id: 'clock', title: 'Wall clock', text: '11:47 and crawling; the tick slows when a lock is close.' },
  { id: 'tornNote', title: 'Torn note', text: '“Old Bell keeps count — long first, then short, then bells.”' },
  { id: 'scheduleCard', title: 'Schedule card', text: 'Old Bell fog signal: 3 long · 9 short · 2 bells.' },
  { id: 'signalCard', title: 'Signal card', text: 'Long = red, short = white, bell = green; count the flashes.' },
];

// How many journal clues the player has found, out of CLUES.length. Pure: unit-tested.
export function clueProgress(state) {
  const found = CLUES.filter((clue) => state.seen[clue.id]).length;
  return { found, total: CLUES.length };
}

// Nodes that need EVERY incoming clue before they unlock (the rest need any one).
const NEEDS_ALL = new Set(['hornCode', 'hornBoxOpen', 'beaconLit', 'chainPull']);

// Breadth-first reachability from `start`, honouring NEEDS_ALL gates.
export function reachableNodes(graph = CLUE_GRAPH) {
  const reached = new Set(['start']);
  let grew = true;
  while (grew) {
    grew = false;
    for (const [node, nexts] of Object.entries(graph)) {
      if (!reached.has(node)) continue;
      for (const next of nexts) {
        if (reached.has(next)) continue;
        if (NEEDS_ALL.has(next)) {
          const parents = Object.entries(graph)
            .filter(([, outs]) => outs.includes(next))
            .map(([name]) => name);
          if (!parents.every((p) => reached.has(p))) continue;
        }
        reached.add(next);
        grew = true;
      }
    }
  }
  return reached;
}

// Fail loudly at startup if any clue, lock or the win state cannot be reached.
export function assertChainSolvable(graph = CLUE_GRAPH) {
  const reached = reachableNodes(graph);
  const missing = Object.keys(graph).filter((node) => !reached.has(node));
  if (missing.length > 0) {
    throw new Error(`clue chain broken, unreachable: ${missing.join(', ')}`);
  }
  return reached;
}
