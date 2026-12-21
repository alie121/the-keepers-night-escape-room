# The Keeper's Night — clue chain design

One room, three locks, three different mechanics. Every code is earned from a clue
inside the room; each step is needed for the next. Keeper Ansel Vire is absent, the
Halden Light is dark, the fog-horn is "Old Bell", and the way out is up through the
lantern hatch.

## The chain

1. **Clue A (hidden in plain sight) — the tide chart.** Six rows of nights, tides and
   hours hang on the back wall. Only one row carries a faint pencil tick:
   **Night 4 · Tide 1 · Hour 7**. Examining the chart up close makes the tick plain.
2. **Lock 1 — desk drawer padlock, rotary digit dial, code 4-1-7** (night, tide, hour,
   in that order; the dial panel says so). Three wheels, click ▲/▼ or use arrow keys.
3. **Inside the drawer:** the **cabinet key** (brass, stamped with a bell) and a
   **torn note** (written clue): *"The Old Bell keeps count — long blasts first, then
   short ones, then bells."* The note gives the *order* for Lock 2, not the numbers.
4. **Clue B (in plain sight) — the schedule card** taped beside the fog-horn box
   (schedule-card clue): **3 long · 9 short · 2 bells**. The card gives the *counts*;
   only with the note's order do they become a code.
5. **Lock 2 — fog-horn box keypad, code 3-9-2.** The keypad starts hidden behind a
   locked cover plate: select the cabinet key in the inventory and click the box to
   expose it, then type the code (C clears, ↵ submits). Wrong tries buzz and shake;
   they are never punished.
6. **Inside the fog-horn box: the signal card** (visual-pattern clue). Three groups
   of flashes — 3 long bars, 1 short dot, 4 bells — with a legend: *long flash = red
   ring, short = white, bell = green; count the flashes in each group: that is the
   notch.*
7. **Lock 3 — hatch ring dial, three coloured rings, notches red 3 · white 1 ·
   green 4.** Each ring has 4 notch positions (1 top, 2 right, 3 bottom, 4 left);
   click a ring to turn its brass marker. Then **pull the chain** beside the pedestal:
   the hatch opens, the Halden Light re-lights, a ship answers. Escape = win.

## Red herring

A **rusty key** hangs on a hook beside the jammed door. It can be taken and carried,
and it fits nothing in the room ("The rusty key fits nothing here. It never did.").
It never blocks progress; the real key is in the drawer.

## Flavour clues (no codes)

- **Logbook** — Ansel's Night 3 and Night 4 entries: names the keeper, the goal,
  confirms the schedule card, and says where the ring setting comes from.
- **Barometer** — needle pinned under STORM, on Ansel's pencil line.
- **Framed sketch** — the tower's three bands, red/white/green, echo the ring
  colours in the same top-to-bottom order.
- **Wall clock** — 11:47 and crawling; the tick slows near an opening lock.
- **Storm window, oil lamp, jammed door** — stakes and the reason the exit is up.

## Clue journal

Eight clues are recorded in the journal (`CLUES` in `clueGraph.js`): logbook, tide
chart, sketch, barometer, clock, torn note, schedule card, signal card. Examining a
clue (or picking up the note / signal card) marks it found; the banner shows
`CLUES n/8`, every overlay panel repeats the count in its bottom strip, and the
`JOURNAL` button or `J` key lists found clues with their text and the rest as
"— not yet found —".

## Puzzle graph

Implemented in `game/src/puzzles/clueGraph.js`; `assertChainSolvable()` runs at
startup in the browser and in the Node test, and throws if any node is unreachable.
`hornCode` and `hornBoxOpen` are AND-gates: both parents must be reached.

```
start ──► tideChart ──► drawerCode (4-1-7) ──► drawerOpen ──► cabinetKey ──► hornCoverOpen ─┐
  │                                              └───────► tornNote ──► hornOrder ──┐        │
  ├────► scheduleCard ──► hornCounts ──────────────────────────────────────────────┴─► hornCode (3-9-2)
  │                                                                                          │
  │                                          hornCoverOpen + hornCode ──► hornBoxOpen ◄─────┘
  │                                                                      └─► signalCard ──► ringOrder
  │                                                                             └─► ringsSet (3-1-4)
  │                                                                                    └─► chainPull ──► win
  ├────► logbook / sketch / barometer / clock   (flavour clues, journal-recorded)
  └────► rustyKey  (red herring, dead end by design)
```

## Hints

Idle timer, reset by every progress event (clue examined, item taken, lock opened).
90 s without progress: a level-1 nudge ("Something on the back wall is out of
place"). 180 s: a level-2 hint naming the object. The HINT button (or `H`) asks
directly. Hints never appear while the player is making progress.
