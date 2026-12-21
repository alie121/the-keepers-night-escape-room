// clueGraph.js — the whole clue chain as a directed graph, plus the startup proof
// that the win state is reachable from the start state. Runs in the browser and in tests.

export const CLUE_GRAPH = {
  start: ['tideChart', 'logbook', 'scheduleCard', 'rustyKey'],
  tideChart: ['drawerCode'],              // pencil tick: Night 4 · Tide 1 · Hour 7
  drawerCode: ['drawerOpen'],             // Lock 1, rotary dial 4-1-7
  drawerOpen: ['cabinetKey', 'tornNote'],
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
  ringsSet: ['chainPull'],
  chainPull: ['win'],
  logbook: [],                            // flavour: names the keeper and the goal
  rustyKey: [],                           // red herring: fits nothing, blocks nothing
  win: [],
};

// Nodes that need EVERY incoming clue before they unlock (the rest need any one).
const NEEDS_ALL = new Set(['hornCode', 'hornBoxOpen']);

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
