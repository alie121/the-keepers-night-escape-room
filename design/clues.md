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
3. **Inside the drawer:** the **cabinet key** (brass, stamped with a bell), a
   **torn note** (written clue): *"The Old Bell keeps count — long blasts first, then
   short ones, then bells."* The note gives the *order* for Lock 2, not the numbers.
   Beside them, **storm matches** — kept dry for the final step.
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
   click a ring to turn its brass marker. Rings alone do not win.
8. **Oil the pedestal.** The **oil can** sits on the crate beside the horn box
   (labelled OIL, visible from the first frame). Select it and click the ring
   pedestal: the beacon wick glistens. The same can refills the hanging lamp.
9. **Light it, then pull.** Select the **matches** from the drawer and click the
   pedestal (a dry wick refuses: *oil first*). With rings set, beacon oiled and
   lit, **pull the chain**: the hatch opens, the Halden Light re-lights, a ship
   answers. Escape = win, graded S/A/B/C. Wrong order is explained, never a
   dead end; oiling/lighting early is allowed and honoured.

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
"— not yet found —". The journal's `DEDUCTION` tab draws the twelve-step chain as
nodes and connecting lines, lit as each step is proven.

## Systems (six, all visible in the HUD)

1. **Oil & light** (`systems/oilLamp.js`) — oil starts at 68%, drains 0.13%/s
   (×3.2 in a gust); glow radius/flame/tick visibility follow it, floor at a
   readable ember. One pour refills +48%. Warnings at 25% and 10%.
2. **Tide & storm** (`systems/tideStorm.js`) — tide starts at 15%, rises 0.1%/s;
   door seep, barometer needle and tide word follow it. Gusts are seeded
   (first at 26 s, then every 34–52 s, 6.5 s envelope): rain slants, chain
   sways, lamp gutters and drinks. Tide 100% caps the grade at B, never ends play.
3. **Fog-horn** (`systems/fogHorn.js`) — after Lock 2, sound 3 long · 9 short ·
   2 bells (button in the box panel or `B`), pulse rings, 4 s cooldown after.
4. **Objective tracker** (`systems/objectives.js`) — eight stages, always on
   screen; `chainBlocker` explains every refused pull.
5. **Deduction journal** (`ui/journal.js`) — clue list + deduction graph.
6. **Keeper grade** (`systems/grade.js`) — 100 points: time 30, attempts 25,
   hints 15, tide remaining 15, oil remaining 15; S ≥ 85, A ≥ 70, B ≥ 55.

## Puzzle graph

Implemented in `game/src/puzzles/clueGraph.js`; `assertChainSolvable()` runs at
startup in the browser and in the Node test, and throws if any node is unreachable.
`hornCode`, `hornBoxOpen`, `beaconLit` and `chainPull` are AND-gates: every parent
must be reached (rings AND a lit beacon before the chain; oil AND matches before
the beacon lights).

```
start ──► tideChart ──► drawerCode (4-1-7) ──► drawerOpen ──► cabinetKey ──► hornCoverOpen ─┐
  │                                              └───────► tornNote ──► hornOrder ──┐        │
  ├────► scheduleCard ──► hornCounts ──────────────────────────────────────────────┴─► hornCode (3-9-2)
  │                                                                                          │
  │                                          hornCoverOpen + hornCode ──► hornBoxOpen ◄─────┘
  │                                                                      └─► signalCard ──► ringOrder
  │                                                                             └─► ringsSet (3-1-4) ──┐
  ├────► oilCan ──► beaconOiled ──┐                                                              ├─► chainPull ──► win
  │   drawerOpen ──► matches ─────┴─► beaconLit ─────────────────────────────────────────────────┘
  ├────► logbook / sketch / barometer / clock   (flavour clues, journal-recorded)
  └────► rustyKey  (red herring, dead end by design)
```

## Hints

Idle timer, reset by every progress event (clue examined, item taken, lock opened).
90 s without progress: a level-1 nudge ("Something on the back wall is out of
place"). 180 s: a level-2 hint naming the object. The HINT button (or `H`) asks
directly. Hints never appear while the player is making progress.
