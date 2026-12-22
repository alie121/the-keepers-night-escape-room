# The Keeper's Night — clue chain design

One room, three locks, three different mechanics. Every code is earned from a clue
inside the room; each step is needed for the next. Keeper Ansel Vire is absent, the
Halden Light is dark, the fog-horn is "Old Bell", and the way out is up through the
lantern hatch.

**Seeded nights.** The codes below are Ansel's designed night, **seed 417** (the
default, and what the screenshots show). Every other seed re-deals all three codes
*and* every clue that states them from one derivation (`systems/seededCodes.js`):
the ticked tide row, the schedule counts, the signal flashes, the logbook's Night 3
entry, journal texts and deduction-node labels. Ranges: dial night 1–6 · tide 0–9 ·
hour 1–9; horn long 2–5 · short 2–9 · bells 1–4; rings 1–4 each. Degenerate codes
(all one digit, plain runs like 123/321, rings already at their resting notches)
are rejected and re-dealt. `?seed=` picks a night; Play Again advances to the next
seed and says so on the win screen and in the journal header.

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
- **Window writing (second hidden-in-plain-sight clue)** — condensation fogs the
  lower-left window pane (clear of the moon). Clicking the window wipes it in
  strokes; the last stroke reveals Ansel's finger-writing: *"oil before flame. — A."*
  A soft hint toward the final order, recorded as the ninth journal clue and a
  deduction-graph node. It resets each night.
- **Storm window, oil lamp, jammed door** — stakes and the reason the exit is up.
- **Moth the cat** — hotspot 16, on the rug clear of the pedestal. Idle breathing
  and tail flicks; ears flat and crouched in gusts; startled, head turned to the
  horn, while Old Bell sounds; watching the lamp when oil is low; asleep curled
  when the tide is calm and the player has been idle 45 s. Clicking her rotates
  short original lines with a meow/purr and earns the Cat Friend medal. She never
  blocks a lock or spoils a code.

## Clue journal

Nine clues are recorded in the journal (`cluesFor(codes)` in `clueGraph.js`):
logbook, tide chart, window writing, sketch, barometer, clock, torn note, schedule
card, signal card. Examining a clue (or picking up the note / signal card) marks it
found; the banner shows `CLUES n/9`, every overlay panel repeats the count in its
bottom strip, and the `JOURNAL` button or `J` key lists found clues with their text
and the rest as "— not yet found —". The journal's `DEDUCTION` tab draws the
thirteen-step chain as nodes and connecting lines, lit as each step is proven, with
this night's numbers on the nodes. Its `MEDALS` tab shows six keeper medals —
No Hints, Swift Keeper (win inside 4:00), Full Oil (win at ≥60% oil), Tide Beaten
(win before HIGH), Cat Friend, Second Night (win a re-dealt seed) — lit once
earned, dim with their condition until then, persisting across Play Again nights
for the session only (no storage).

## Systems (seven, all visible in the HUD)

1. **Oil & light** (`systems/oilLamp.js`) — oil starts at 68%, drains 0.13%/s
   (×3.2 in a gust); glow radius/flame/tick visibility follow it, floor at a
   readable ember. One pour refills +48%. Warnings at 25% and 10%.
2. **Tide & storm** (`systems/tideStorm.js`) — tide starts at 15%, rises 0.1%/s;
   door seep, barometer needle and tide word follow it. Gusts are seeded
   (first at 26 s, then every 34–52 s, 6.5 s envelope): rain slants, chain
   sways, lamp gutters and drinks. Tide 100% caps the grade at B, never ends play.
3. **Fog-horn** (`systems/fogHorn.js`) — after Lock 2, sound this night's signal
   (button in the box panel or `B`), pulse rings, 4 s cooldown after.
4. **Objective tracker** (`systems/objectives.js`) — eight stages, always on
   screen; `chainBlocker` explains every refused pull.
5. **Deduction journal** (`ui/journal.js`) — clue list + deduction graph.
6. **Keeper grade & medals** (`systems/grade.js`, `systems/medals.js`) — 100
   points: time 30, attempts 25, hints 15, tide remaining 15, oil remaining 15;
   S ≥ 85, A ≥ 70, B ≥ 55. Six medals evaluated live and at the win.
7. **Seeded nights** (`systems/seededCodes.js`) — one seed deals codes + clues;
   seed 417 canonical, Play Again advances, `?seed=` selects. The cat
   (`systems/cat.js`) and condensation clue ride on the existing systems.

## Puzzle graph

Implemented in `game/src/puzzles/clueGraph.js`; `assertChainSolvable()` runs at
startup in the browser and in the Node test, and throws if any node is unreachable.
`hornCode`, `hornBoxOpen`, `beaconLit`, `mirrorAligned` and `chainPull` are
AND-gates: every parent must be reached (rings AND a lit beacon AND an aligned
mirror before the chain; oil AND matches before the beacon lights; the mirror
angle AND a lit beacon before the beam can land).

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
  ├────► windowWriting ──► beaconOiled   (soft hint: oil before flame)
  ├────► logbook / sketch / barometer / clock   (flavour clues, journal-recorded)
  └────► rustyKey  (red herring, dead end by design)
```

## Hints

Idle timer, reset by every progress event (clue examined, item taken, lock opened).
90 s without progress: a level-1 nudge ("Something on the back wall is out of
place"). 180 s: a level-2 hint naming the object. The HINT button (or `H`) asks
directly. Hints never appear while the player is making progress.

## Final mechanics (passes after the counted entry)

- **Mirror and beam (required gate).** A brass mirror hangs on the back wall
  beside the hatch; a brass sensor plate sits on the pedestal front. The
  hanging lamp's beam strikes the mirror and reflects to wherever the tilt
  throws it. Arrow keys tilt in steps, Enter locks. The angle clue is Ansel's
  pencilled note pinned under the frame, read in the mirror close-up:
  **"Three clicks sunward from rest, then lock." — A.** It encodes a tilt of
  **3 steps** from the rest notch (`MIRROR_TARGET_STEPS = 3` of 8). Locked
  there, `mirrorAligned` is true, the plate glows, and only then will the
  chain pull win. Objective stage `mirror` follows lighting the beacon, with
  its own two idle hints; the timer is unchanged.
- **Pressure valve (optional).** Brass lever and gauge on the crate front.
  Hold (mouse or Space) to raise the needle, release inside the green band:
  `valveTuned`, and the lamp oil refills to 100% once. Release outside: the
  needle drops with a hiss, no progress lost.
- **Lens tray (optional).** Three draggable lenses (red, white, green) in a
  tray beside the ring pedestal. The logbook gives the order — "as Old Bell
  rings: long, short, bell" — i.e. red, white, green. Correct: `lensesSorted`
  plus a bonus journal line. Wrong: they snap back.
- **Breaker switches (optional).** Four toggles under the barometer, labelled
  Night 1–4. The tide chart's foot carries four dots (filled = up):
  up, down, up, up. Correct: `breakersSet`, the lamp flickers brighter
  (visual only).

The three optionals never block the win, have no hints, and never become the
current objective.
