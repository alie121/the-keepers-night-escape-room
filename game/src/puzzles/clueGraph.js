// clueGraph.js — the whole clue chain as a directed graph, plus the startup proof
// that the win state is reachable from the start state. Runs in the browser and in tests.

export const CLUE_GRAPH = {
  start: ['tideChart', 'logbook', 'scheduleCard', 'rustyKey', 'sketch', 'barometer', 'clock', 'oilCan', 'windowWriting', 'mirrorFrame'],
  tideChart: ['drawerCode'],              // pencil tick: night · tide · hour (seeded)
  drawerCode: ['drawerOpen'],             // Lock 1, rotary dial
  drawerOpen: ['cabinetKey', 'tornNote', 'matches'],
  tornNote: ['hornOrder'],                // "long blasts first, then short, then bells"
  scheduleCard: ['hornCounts'],           // long · short · bells counts (seeded)
  hornOrder: ['hornCode'],
  hornCounts: ['hornCode'],               // Lock 2 keypad needs both clues
  cabinetKey: ['hornCoverOpen'],          // key exposes the keypad
  hornCoverOpen: ['hornBoxOpen'],
  hornCode: ['hornBoxOpen'],
  hornBoxOpen: ['signalCard'],
  signalCard: ['ringOrder'],              // flash counts decode to ring notches
  ringOrder: ['ringsSet'],                // Lock 3, red · white · green notches (seeded)
  oilCan: ['beaconOiled'],                // can from the crate oils the pedestal lamp
  matches: ['beaconLit'],                 // storm matches from the drawer light it
  beaconOiled: ['beaconLit'],             // a dry wick will not catch: oil first
  ringsSet: ['chainPull'],
  beaconLit: ['mirrorAligned', 'chainPull'], // lit beacon feeds the mirror beam
  mirrorFrame: ['mirrorAngle'],           // pencilled note: three clicks sunward
  mirrorAngle: ['mirrorAligned'],
  mirrorAligned: ['chainPull'],           // rings, lit beacon AND aligned mirror
  chainPull: ['win'],
  logbook: [],                            // flavour: names the keeper and the goal
  sketch: [],                             // ring colours, top to bottom: red, white, green
  barometer: [],                          // storm lore: the needle never leaves STORM
  clock: [],                              // feedback lore: the tick slows near an opening lock
  windowWriting: ['beaconOiled'],         // finger-writing in the mist: oil before flame (soft hint)
  rustyKey: [],                           // red herring: fits nothing, blocks nothing
  win: [],
};

// The nine clues the journal records, in the order the room tends to give them
// up. Texts are dealt from the night's codes, so a re-seeded night rewrites its
// own clues. Each id matches a state.seen flag set on examine or pickup.
export function cluesFor(codes) {
  const [night, tide, hour] = codes.drawer;
  const [long, short, bells] = codes.horn;
  return [
    { id: 'logbook', title: 'Keeper\'s logbook', text: 'Rings from the signal card; oil and light the pedestal; then the chain.' },
    { id: 'tideChart', title: 'Tide chart tick', text: `Night ${night} · Tide ${tide} · Hour ${hour} — night, tide, hour, in that order.` },
    { id: 'windowWriting', title: 'Window writing', text: 'Finger-writing in the mist: “oil before flame.”' },
    { id: 'sketch', title: 'Framed sketch', text: 'Three tower bands, top to bottom: red, white, green.' },
    { id: 'barometer', title: 'Barometer', text: 'Needle pinned under STORM, on Ansel\'s pencil line.' },
    { id: 'clock', title: 'Wall clock', text: '11:47 and crawling; the tick slows when a lock is close.' },
    { id: 'tornNote', title: 'Torn note', text: '“Old Bell keeps count — long first, then short, then bells.”' },
    { id: 'scheduleCard', title: 'Schedule card', text: `Old Bell fog signal: ${long} long · ${short} short · ${bells} bells.` },
    { id: 'signalCard', title: 'Signal card', text: 'Long = red, short = white, bell = green; count the flashes.' },
  ];
}

export const CLUE_TOTAL = 9;

// How many journal clues the player has found, out of CLUE_TOTAL. Pure.
export function clueProgress(state) {
  const found = cluesFor(state.codes).filter((clue) => state.seen[clue.id]).length;
  return { found, total: CLUE_TOTAL };
}

// Nodes that need EVERY incoming clue before they unlock (the rest need any one).
const NEEDS_ALL = new Set(['hornCode', 'hornBoxOpen', 'beaconLit', 'mirrorAligned', 'chainPull']);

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
