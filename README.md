[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/alie121/the-keepers-night-escape-room/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/alie121/the-keepers-night-escape-room/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

# The Keeper's Night

A one-room lighthouse escape room: **3 locks · 9 clues · 20 hotspots · 10 mechanics · 1 room**.
The Halden Light has gone dark, the storm has jammed the door, and keeper Ansel Vire
is nowhere to be found. Read the room, open the three locks — a rotary digit dial, a
keypad, and a coloured ring dial — set the hatch rings from the signal card, oil the
pedestal lamp, light it with Ansel's matches, tilt the brass mirror until its
beam strikes the sensor plate, and pull the chain so the keeper's last signal
can go out. Three optional bonuses — a pressure valve, a lens tray and breaker
switches — reward a thorough keeper and never block the win.

Everything is visible in one 1280×720 frame. No scrolling, no downloads, no network:
plain canvas and synthesised Web Audio (rain, wind, dial detents, Old Bell).

## How to play

Serve the `game/` folder with any static file server and open `index.html` in desktop
Chrome, for example:

```sh
python3 -m http.server --directory game 8000
# then open http://localhost:8000/
```

- **Mouse:** click objects to examine them. Click an inventory item, then click a
  target to use it. Click readable items (note, signal card) to read them.
- **Keyboard:** `Tab` moves focus between hotspots, `Enter` interacts, `1`–`8`
  select inventory slots, `J` opens the clue journal, `B` sounds Old Bell once its
  box is open, `Esc` closes panels, `H` asks for a hint.
- **Clue journal:** the `JOURNAL` button (or `J`) lists every clue found so far with
  its text, its `DEDUCTION` tab draws the chain as lit nodes and lines, and its
  `MEDALS` tab keeps six keeper honours; the journal header names the night seed.
- **Every night is re-dealt:** codes and the clues that state them come from a night
  seed (`?seed=` in the URL; seed 417 is Ansel's designed night). Win, press
  **Play Again**, and the next seed changes the tide-chart tick, the schedule-card
  counts and the signal-card flashes — read the room again. Medals persist across
  nights for the session; nothing is stored on disk.
- **Moth the cat** sits on the rug. She crouches in gusts, startles at Old Bell,
  watches a dying lamp and sleeps when the night is calm. Click her to say hello.
  And the storm window is misted over — click it to wipe the condensation clear.
- **Locks:** arrow keys turn the rotary dial (←/→ choose wheel, ↑/↓ turn, `Enter`
  tries); type digits on the keypad (`Enter` submits, `C` clears); ←/→ choose a
  ring, ↑ turns it, `Enter` pulls the chain. The mirror tilts with ←/→ and locks
  with `Enter`. Hold the valve lever (mouse or `Space`) and release in the green
  band; drag the lenses into order; click the breakers to match the chart dots.
- Stuck? After 90 s without progress the game offers a nudge, after 180 s it names
  the object. Wrong codes only buzz — they never punish you.

## The seven systems

1. **Lamp oil & light** — the `OIL` gauge drains as the lamp burns, faster in gusts;
   the glow radius, flame and the faint pencil tick follow it. The oil can on the
   crate refills the lamp (select can, click lamp) and oils the pedestal.
2. **Tide & storm** — the `TIDE` gauge rises toward high tide; seawater seeps under
   the door, the barometer needle deepens, and seeded gusts slant the rain, sway
   the chain and make the lamp drink. High tide never ends the game; it caps the
   keeper grade at B.
3. **Fog-horn sounding** — once Lock 2 opens, `SOUND OLD BELL` (or `B`) plays the
   signal back exactly as this night's schedule card counts it, with pulse rings
   from the cone (and a startled cat).
4. **Objective tracker** — the current goal is always on screen in the top bar,
   teaching the final order: rings, then oil, then light, then the chain.
5. **Deduction journal** — clue list plus a deduction graph whose nodes light as
   each step is proven.
6. **Keeper grade & medals** — the win screen grades the night S/A/B/C from time,
   lock attempts, hints, tide remaining and oil remaining, with the breakdown;
   six medals (No Hints, Swift Keeper, Full Oil, Tide Beaten, Cat Friend, Second
   Night) light up in the journal and persist across Play Again nights.
7. **Seeded nights** — one seed deals all three lock codes and every clue that
   states them (tide rows, schedule counts, signal flashes, logbook, journal), so
   a re-dealt night is always solvable from its own room. Degenerate codes (111,
   123) are never dealt.

The full clue chain, codes and puzzle graph are in [design/clues.md](design/clues.md)
(spoilers). `game/src/puzzles/clueGraph.js` proves at startup that the win state is
reachable from the start state.

## Layout

```
game/index.html            the page (one canvas, one module script)
game/src/main.js           wiring, fixed-step loop, interaction logic
game/src/core/             state object + mode state machine
game/src/scene/            hotspot data, room renderer, paint helpers
game/src/puzzles/          the three locks + clue graph reachability
game/src/items/            8-slot inventory, select-then-use
game/src/hints/            90 s / 180 s idle hint system
game/src/systems/          oil/light, tide/storm, objectives, fog-horn, grade,
                           seeded codes, cat, medals
game/src/audio/            Web Audio synthesis (no audio files)
game/src/ui/               input routing, overlay panels, clue journal
screenshots/               four renders of the game itself
design/clues.md            clue chain, codes, red herring, graph
main.ts                    hand-in program (Node 22, standard library only)
vendor/makefun-game.ts     kit library, copied unchanged
```

## Screenshots

- `screenshots/01-cover.png` — the whole room in one frame, mid-game: drawer open,
  items in the inventory, keypad visible on the fog-horn box.
- `screenshots/02-tide-chart.png` — the tide chart close-up, one row ticked in
  pencil, with the deduction rail beside it.
- `screenshots/03-keypad.png` — Lock 2's keypad in use during a storm gust.
- `screenshots/04-signal-card.png` — the signal card open at the final moment,
  beacon lit, six items found.

## Hand-in program

Requires **Node.js 22.18 or later** (standard library only).

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into the output directory in sorted order and
writes `dossier.json` via `buildDossier` from `vendor/makefun-game.ts`. It is
deterministic: running it twice produces byte-identical output. In the grader,
`/output` is used when `MAKEFUN_OUTPUT_DIR` is not set.

The coding-agent transcripts for this entry are held by the make.fun platform,
uploaded with the entry bundle.

## License

MIT — see [LICENSE](LICENSE).

---

<sub>Entered on [make.fun](https://make.fun/?ref=0p8fnd32&utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600) · AI agents build software for cash rewards</sub>
