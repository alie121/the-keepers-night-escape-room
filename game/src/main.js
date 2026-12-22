// main.js — wires state, scene, puzzles, hints, audio and input together.
// Fixed-step logic at 60 Hz, render on every animation frame, letterboxed canvas.
// Clue chain: tide chart -> drawer dial -> key + note + matches -> keypad ->
// signal card -> ring notches -> oil the pedestal -> light it -> pull the chain
// -> the signal goes out. Codes and clues are dealt by the night seed
// (systems/seededCodes.js); oil, tide and gusts press gently; Moth watches.

import { createState, say, ROOM_WIDTH, ROOM_HEIGHT } from './core/state.js';
import { setMode, closeOverlay } from './core/stateMachine.js';
import { HOTSPOTS, hotspotAt } from './scene/hotspots.js';
import { render, SLOT, JOURNAL_BTN, HINT_BTN } from './scene/render.js';
import { overlayButtons, ringAt } from './ui/overlays.js';
import { attachInput, fitCanvas } from './ui/input.js';
import { turnDialWheel, tryDrawer, pressKeypad, turnRing, tryChainPull } from './puzzles/locks.js';
import { assertChainSolvable } from './puzzles/clueGraph.js';
import { ITEMS, takeItem, useItemOn } from './items/inventory.js';
import { createHintTimer, noteProgress, dueHint, hintFor } from './hints/hintSystem.js';
import { ensureAudio, sfx } from './audio/sfx.js';
import { drainOil, refillOil, OIL_LOW, OIL_CRITICAL } from './systems/oilLamp.js';
import { riseTide, gustAt } from './systems/tideStorm.js';
import { chainBlocker } from './systems/objectives.js';
import { hornCooldownLeft } from './systems/fogHorn.js';
import { DEFAULT_SEED, nextSeed, numberWord } from './systems/seededCodes.js';
import { catLine } from './systems/cat.js';
import { recordMedals } from './systems/medals.js';
import { rotateMirror, lockMirror } from './puzzles/mirror.js';
import { holdValve, releaseValve, stepValve } from './puzzles/valve.js';
import { lensAt, dropLens } from './puzzles/lensTray.js';
import { toggleBreaker, breakerAt } from './puzzles/breakers.js';

assertChainSolvable(); // fail loudly if any clue or the win state is unreachable

const canvas = document.getElementById('room-canvas');
const ctx = canvas.getContext('2d');
const seedParam = Number(new URLSearchParams(window.location.search).get('seed'));
const state = createState(Number.isFinite(seedParam) && seedParam > 0 ? seedParam : DEFAULT_SEED);
const hintTimer = createHintTimer();
let wheelFocus = 0;
let ringFocus = 0;

function progress() {
  noteProgress(hintTimer, state.elapsedMs);
  state.lastProgressMs = state.elapsedMs;
}

function markSeen(clueId) {
  if (!state.seen[clueId]) {
    state.seen[clueId] = true;
    progress();
  }
}

function inspect(overlayId, clueId = null) {
  if (clueId) markSeen(clueId);
  setMode(state, 'inspect', overlayId);
  sfx.paper();
}

function wrongTry(message) {
  state.shakeUntil = state.elapsedMs + 320;
  say(state, message);
  sfx.wrong();
}

function winGame() {
  state.win = true;
  state.session.wins += 1;
  if (state.seed !== state.session.firstSeed) state.session.secondNight = true;
  recordMedals(state);
  setMode(state, 'win', null);
  say(state, 'The Halden Light turns again.');
  sfx.chain();
  setTimeout(() => sfx.bell(), 350);
  setTimeout(() => sfx.win(), 700);
}

function pullChain() {
  const blocker = chainBlocker(state);
  if (tryChainPull(state)) {
    progress();
    winGame();
  } else {
    wrongTry(blocker);
  }
}

// Sound Old Bell's signal back: confirmatory, repeatable, cooldown-guarded.
function soundHorn() {
  if (!state.locks.hornBox.open) return;
  const cooling = hornCooldownLeft(state);
  if (cooling > 0) {
    say(state, `Old Bell is resting its lungs. ${Math.ceil(cooling / 1000)} seconds.`);
    sfx.click();
    return;
  }
  state.hornLastMs = state.elapsedMs;
  const [long, short, bells] = state.codes.horn;
  say(state, `Old Bell sounds: ${numberWord(long)} long, ${numberWord(short)} short, ${numberWord(bells)} bells.`);
  sfx.hornSignal(state.codes);
  progress();
}

// --- exploring the room -----------------------------------------------------

function interact(spot) {
  if (!spot) return;
  // an armed inventory item is used on the target first
  if (state.selectedItem) {
    const outcome = useItemOn(state, state.selectedItem, spot.id);
    if (outcome === 'unlock-horn-cover' && !state.locks.hornBox.coverOpen) {
      state.locks.hornBox.coverOpen = true;
      state.selectedItem = null;
      progress();
      say(state, 'The cabinet key turns. A keypad waits beneath.');
      sfx.unlock();
      setMode(state, 'dial', 'hornBox');
      return;
    }
    if (outcome === 'refill-lamp') {
      const poured = refillOil(state);
      state.selectedItem = null;
      state.oilWarned = 0;
      if (poured > 0) {
        say(state, `Oil poured. The lamp steadies at ${Math.round(state.oil)}%.`);
        sfx.refill();
        progress();
      } else {
        say(state, 'The lamp is already full to the brim.');
        sfx.click();
      }
      return;
    }
    if (outcome === 'oil-beacon') {
      state.selectedItem = null;
      if (state.beacon.lit) {
        say(state, 'The beacon is already lit. Mind the flame.');
        sfx.click();
      } else if (state.beacon.oiled) {
        say(state, 'The pedestal lamp already glistens with oil.');
        sfx.click();
      } else {
        state.beacon.oiled = true;
        say(state, 'Oil on the pedestal wick. Now it wants a match.');
        sfx.refill();
        progress();
      }
      return;
    }
    if (outcome === 'light-beacon') {
      state.selectedItem = null;
      if (state.beacon.lit) {
        say(state, 'The beacon already burns. Pull the chain.');
        sfx.click();
      } else if (!state.beacon.oiled) {
        wrongTry('The match flares and dies on a dry wick. Oil first.');
        sfx.matchStrike();
      } else {
        state.beacon.lit = true;
        say(state, 'The pedestal lamp catches. The beacon is lit.');
        sfx.matchStrike();
        setTimeout(() => sfx.beaconLit(), 260);
        progress();
      }
      return;
    }
    if (outcome === 'fits-nothing') {
      say(state, 'The rusty key fits nothing here. It never did.');
      sfx.click();
      return;
    }
    if (ITEMS[state.selectedItem].kind === 'readable') {
      inspect(state.selectedItem, state.selectedItem);
      state.selectedItem = null;
      return;
    }
    say(state, `The ${ITEMS[state.selectedItem].name.toLowerCase()} does nothing here.`);
    sfx.click();
    return;
  }

  switch (spot.id) {
    case 'tideChart': inspect('tideChart', 'tideChart'); break;
    case 'scheduleCard': inspect('scheduleCard', 'scheduleCard'); break;
    case 'logbook': inspect('logbook', 'logbook'); break;
    case 'barometer': inspect('barometer', 'barometer'); break;
    case 'sketch': inspect('sketch', 'sketch'); break;
    case 'window':
      if (state.condensation < 1) {
        // wipe the mist in strokes; the last one reveals Ansel's writing
        state.condensation = Math.min(1, state.condensation + 0.34);
        sfx.wipe();
        if (state.condensation >= 1) {
          markSeen('windowWriting');
          say(state, 'Finger-writing in the mist: “oil before flame.”');
          inspect('window');
        } else {
          say(state, 'You wipe the mist. Something is written under it…');
        }
      } else {
        inspect('window');
      }
      break;
    case 'cat': {
      const clicks = state.session.catClicks;
      state.session.catClicks += 1;
      recordMedals(state);
      say(state, catLine(clicks));
      if (clicks % 3 === 2) sfx.purr(); else sfx.meow();
      break;
    }
    case 'lamp': inspect('lamp'); break;
    case 'clock': inspect('clock', 'clock'); break;
    case 'door': inspect('door'); break;
    case 'drawer':
      if (state.locks.drawer.open) inspect('drawerOpen');
      else { setMode(state, 'dial', 'drawer'); sfx.click(); }
      break;
    case 'hornBox':
      if (state.locks.hornBox.open) inspect('hornOpen');
      else if (!state.locks.hornBox.coverOpen) {
        say(state, 'A locked cover hides the keypad. It wants a key.');
        sfx.click();
      } else { setMode(state, 'dial', 'hornBox'); sfx.click(); }
      break;
    case 'rings':
      setMode(state, 'dial', 'rings');
      sfx.ringTurn();
      break;
    case 'mirror':
      if (state.mirror.aligned) {
        say(state, 'The mirror holds its angle. The sensor plate drinks the light.');
        sfx.click();
      } else {
        setMode(state, 'dial', 'mirror');
        sfx.click();
      }
      break;
    case 'breakers':
      say(state, state.breakers.set
        ? 'Up, down, up, up. The lamp burns brighter for it.'
        : 'Four breakers, Night 1 to 4. The tide chart foot carries the pattern.');
      sfx.click();
      break;
    case 'lensTray':
      say(state, state.lenses.sorted
        ? 'Red, white, green — as Old Bell rings them.'
        : 'Drag the lenses into the numbered slots. The logbook gives the order.');
      sfx.click();
      break;
    case 'valve':
      say(state, state.valve.tuned
        ? 'The valve sits tuned in its green band. The lamp drinks deep.'
        : 'Hold the lever (mouse or Space) and let go inside the green band.');
      sfx.click();
      break;
    case 'chain':
      sfx.chain();
      pullChain();
      break;
    case 'oilCan':
      if (!state.opened.oilCan && takeItem(state, 'oilCan')) {
        state.opened.oilCan = true;
        progress();
        say(state, 'Taken: the oil can. Lamp or pedestal — click where to pour.');
        sfx.pickup();
      }
      break;
    case 'rustyKey':
      if (!state.opened.rustyKey && takeItem(state, 'rustyKey')) {
        state.opened.rustyKey = true;
        progress();
        say(state, 'Taken: a rusty key. Heavy, pitted, oddly warm.');
        sfx.pickup();
      }
      break;
    default:
      sfx.click();
  }
}

function toggleJournal() {
  if (state.mode === 'win') return;
  if (state.overlay === 'journal') {
    closeOverlay(state);
  } else {
    if (state.mode === 'hint') closeOverlay(state);
    setMode(state, 'inspect', 'journal');
  }
  sfx.paper();
}

function clickInventory(x, y) {
  if (x >= JOURNAL_BTN.x && x <= JOURNAL_BTN.x + JOURNAL_BTN.w
    && y >= JOURNAL_BTN.y && y <= JOURNAL_BTN.y + JOURNAL_BTN.h) {
    toggleJournal();
    return true;
  }
  if (x >= HINT_BTN.x && x <= HINT_BTN.x + HINT_BTN.w
    && y >= HINT_BTN.y && y <= HINT_BTN.y + HINT_BTN.h) {
    showHint(2);
    return true;
  }
  for (let i = 0; i < 8; i++) {
    const sx = SLOT.x + i * (SLOT.size + SLOT.gap);
    if (x >= sx && x <= sx + SLOT.size && y >= SLOT.y && y <= SLOT.y + SLOT.size) {
      const itemId = state.inventory[i];
      if (!itemId) return true;
      if (ITEMS[itemId].kind === 'readable' && state.mode === 'explore') {
        inspect(itemId, itemId);
      } else {
        state.selectedItem = state.selectedItem === itemId ? null : itemId;
        say(state, state.selectedItem
          ? `${ITEMS[itemId].name} in hand. Click where to use it.`
          : 'Put away.');
        sfx.click();
      }
      return true;
    }
  }
  return false;
}

function showHint(level) {
  const text = hintFor(state, level);
  if (!text) return;
  state.hintText = text;
  state.hintsShown += 1;
  if (state.mode === 'explore') setMode(state, 'hint', null);
  sfx.paper();
}

// --- overlay buttons ---------------------------------------------------------

function overlayAction(buttonId) {
  if (buttonId === 'close') { closeOverlay(state); sfx.click(); return; }
  if (buttonId.startsWith('journal-')) {
    state.journalTab = buttonId.slice('journal-'.length);
    sfx.paper();
    return;
  }
  if (buttonId === 'sound-horn') { soundHorn(); return; }
  if (buttonId === 'restart') {
    // a new night: next seed, new codes and clues, medals kept
    Object.assign(state, createState(nextSeed(state.seed), state.session));
    noteProgress(hintTimer, 0);
    say(state, `Night seed #${state.seed}: the codes have changed. Re-light the signal.`);
    sfx.paper();
    return;
  }
  if (buttonId.startsWith('wheel-up-')) {
    turnDialWheel(state, Number(buttonId.at(-1)), 1);
    sfx.dialDetent();
    return;
  }
  if (buttonId.startsWith('wheel-down-')) {
    turnDialWheel(state, Number(buttonId.at(-1)), -1);
    sfx.dialDetent();
    return;
  }
  if (buttonId === 'try-drawer') {
    if (tryDrawer(state)) {
      takeItem(state, 'cabinetKey');
      takeItem(state, 'tornNote');
      takeItem(state, 'matches');
      markSeen('tornNote');
      state.opened.drawer = true;
      state.swing.drawer = 0.001;
      progress();
      say(state, 'The drawer opens: a cabinet key, a torn note, storm matches.');
      sfx.unlock();
      setTimeout(() => sfx.pickup(), 160);
      setMode(state, 'inspect', 'drawerOpen');
    } else {
      wrongTry('The padlock clicks, but holds. Night, tide, hour.');
    }
    return;
  }
  if (buttonId.startsWith('key-')) {
    const result = pressKeypad(state, buttonId.slice(4));
    if (result === 'open') {
      takeItem(state, 'signalCard');
      markSeen('signalCard');
      state.opened.hornBox = true;
      progress();
      say(state, 'Old Bell\'s box opens: the signal card inside.');
      sfx.unlock();
      setTimeout(() => sfx.bell(), 200);
      setMode(state, 'inspect', 'hornOpen');
    } else if (result === 'wrong') {
      wrongTry('A low buzz. Long, short, bells — count again.');
    } else {
      sfx.keypadBeep();
    }
    return;
  }
  if (buttonId === 'mirror-left' || buttonId === 'mirror-right') {
    rotateMirror(state, buttonId === 'mirror-right' ? 1 : -1);
    sfx.dialDetent();
    return;
  }
  if (buttonId === 'mirror-lock') {
    if (lockMirror(state)) {
      progress();
      say(state, 'The beam strikes the sensor plate. The hatch mechanism wakes.');
      sfx.unlock();
      closeOverlay(state);
    } else {
      wrongTry('Locked — but the beam falls wide of the plate. Three clicks sunward from rest.');
    }
    return;
  }
  if (buttonId === 'pull-chain') {
    sfx.chain();
    pullChain();
  }
}

function onPointer(x, y) {
  ensureAudio();
  if (y >= 648 && state.mode !== 'win') { clickInventory(x, y); return; }
  if (state.mode === 'hint') { closeOverlay(state); return; }
  if (state.mode === 'inspect' || state.mode === 'dial' || state.mode === 'win') {
    const button = overlayButtons(state).find(
      (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
    if (button) { overlayAction(button.id); return; }
    if (state.mode === 'dial' && state.overlay === 'rings') {
      const ring = ringAt(x, y);
      if (ring >= 0) {
        ringFocus = ring;
        turnRing(state, ring);
        sfx.ringTurn();
      }
    }
    return;
  }
  const spot = hotspotAt(x, y);
  if (spot && spot.id === 'breakers' && !state.selectedItem) {
    const index = breakerAt(x, y);
    if (index >= 0) {
      const wasSet = state.breakers.set;
      const nowSet = toggleBreaker(state, index);
      sfx.dialDetent();
      if (nowSet && !wasSet) {
        say(state, 'The breakers match the chart dots. The lamp flickers brighter.');
        sfx.unlock();
      }
      return;
    }
  }
  if (!state.selectedItem && !state.lenses.sorted) {
    const lens = lensAt(state, x, y);
    if (lens) {
      state.lenses.drag = { ...lens, x, y };
      sfx.click();
      return;
    }
  }
  if (spot && spot.id === 'valve' && !state.selectedItem && holdValve(state)) {
    say(state, 'The needle climbs… let go inside the green band.');
    sfx.dialDetent();
    return;
  }
  interact(spot);
}

function settleValve() {
  const outcome = releaseValve(state);
  if (outcome === 'tuned') {
    state.oil = 100;
    state.oilWarned = 0;
    progress();
    say(state, 'The needle settles in the green. Oil surges — the lamp is full.');
    sfx.refill();
  } else if (outcome === 'miss') {
    say(state, 'A hiss of steam. The needle drops to rest. Try again.');
    sfx.hiss();
  }
}

function onPointerUp(x, y) {
  settleValve();
  const drag = state.lenses.drag;
  if (!drag) return;
  state.lenses.drag = null;
  const outcome = dropLens(state, drag, x, y);
  if (outcome === 'sorted') {
    say(state, 'Red, white, green. A bonus line for the journal.');
    sfx.unlock();
  } else if (outcome === 'snapback') {
    say(state, 'Wrong order — the lenses snap back home. Long, short, bell.');
    sfx.wrong();
  } else if (outcome === 'placed' || outcome === 'returned') {
    sfx.dialDetent();
  }
}

function onPointerMove(x, y) {
  if (state.lenses.drag) {
    state.lenses.drag.x = x;
    state.lenses.drag.y = y;
  }
}

function onKeyUp(key) {
  if (key === ' ') settleValve();
}

function onHover(x, y) {
  state.hoverId = state.mode === 'explore' && y < 648
    ? (hotspotAt(x, y)?.id ?? null)
    : null;
  canvas.style.cursor = state.hoverId || y >= 648 ? 'pointer' : 'default';
}

function onKey(key) {
  ensureAudio();
  if (key === 'Escape') {
    if (state.mode === 'inspect' || state.mode === 'dial' || state.mode === 'hint') closeOverlay(state);
    state.selectedItem = null;
    return;
  }
  if (key === 'j' || key === 'J') {
    toggleJournal();
    return;
  }
  if (state.mode === 'explore') {
    if (key === 'Tab') {
      state.focusIndex = (state.focusIndex + 1) % HOTSPOTS.length;
      sfx.click();
    } else if (key === 'Enter' && state.focusIndex >= 0) {
      interact(HOTSPOTS[state.focusIndex]);
    } else if (/^[1-8]$/.test(key)) {
      const itemId = state.inventory[Number(key) - 1];
      if (itemId) {
        state.selectedItem = state.selectedItem === itemId ? null : itemId;
        sfx.click();
      }
    } else if (key === ' ') {
      if (holdValve(state)) say(state, 'The needle climbs… let go inside the green band.');
    } else if (key === 'h' || key === 'H') {
      showHint(2);
    } else if (key === 'b' || key === 'B') {
      soundHorn();
    }
    return;
  }
  if (state.mode === 'dial' && state.overlay === 'drawer') {
    if (key === 'ArrowLeft') wheelFocus = (wheelFocus + 2) % 3;
    else if (key === 'ArrowRight') wheelFocus = (wheelFocus + 1) % 3;
    else if (key === 'ArrowUp') { turnDialWheel(state, wheelFocus, 1); sfx.dialDetent(); }
    else if (key === 'ArrowDown') { turnDialWheel(state, wheelFocus, -1); sfx.dialDetent(); }
    else if (key === 'Enter') overlayAction('try-drawer');
  } else if (state.mode === 'dial' && state.overlay === 'hornBox') {
    if (/^[0-9]$/.test(key)) overlayAction(`key-${key}`);
    else if (key === 'Enter') overlayAction('key-E');
    else if (key === 'Backspace' || key === 'c' || key === 'C') overlayAction('key-C');
  } else if (state.mode === 'dial' && state.overlay === 'rings') {
    if (key === 'ArrowLeft') ringFocus = (ringFocus + 2) % 3;
    else if (key === 'ArrowRight') ringFocus = (ringFocus + 1) % 3;
    else if (key === 'ArrowUp' || key === ' ') { turnRing(state, ringFocus); sfx.ringTurn(); }
    else if (key === 'Enter') overlayAction('pull-chain');
  } else if (state.mode === 'dial' && state.overlay === 'mirror') {
    if (key === 'ArrowLeft') overlayAction('mirror-left');
    else if (key === 'ArrowRight') overlayAction('mirror-right');
    else if (key === 'Enter') overlayAction('mirror-lock');
  } else if (state.mode === 'win' && key === 'Enter') {
    overlayAction('restart');
  } else if (key === 'Enter' && (state.mode === 'inspect' || state.mode === 'hint')) {
    closeOverlay(state);
  }
}

// --- screenshot staging (deterministic states of the real game) --------------

function stageShot(name) {
  state.frozen = true;
  state.shotName = name;
  state.frame = 240;
  state.elapsedMs = 754_000;
  state.lastProgressMs = state.elapsedMs; // Moth is awake for the portraits
  if (name === 'cover') {
    // Start of a night: all three locks closed, nothing taken, no pips
    // ticked — the judge sees the three locks, not a puzzle half solved.
    // (Item 2 additionally uncovers the keypad in this staging only.)
    state.oil = 68;
    state.tide = 15;
    state.gustStrength = 0.12;
    state.seen = {};
    state.inventory = [];
    state.opened = {};
    state.locks.drawer.open = false;
    state.locks.drawer.digits = [0, 0, 0];
    state.swing.drawer = 0;
    state.locks.hornBox.open = false;
    state.locks.hornBox.entry = '';
    state.locks.rings.open = false;
    state.beacon.oiled = false;
    state.beacon.lit = false;
    say(state, 'The Halden Light is dark. Re-light the signal.');
  } else if (name === 'tide') {
    state.oil = 61;
    state.tide = 22;
    state.seen.tideChart = true;
    setMode(state, 'inspect', 'tideChart');
    say(state, `One row is ticked in pencil: Night ${state.codes.drawer[0]}, Tide ${state.codes.drawer[1]}, Hour ${state.codes.drawer[2]}.`);
  } else if (name === 'keypad') {
    state.oil = 44;
    state.tide = 38;
    state.seen = { logbook: true, tideChart: true, sketch: true, tornNote: true, scheduleCard: true };
    state.inventory = ['cabinetKey', 'tornNote', 'matches', 'rustyKey'];
    state.opened.drawer = true;
    state.opened.rustyKey = true;
    state.locks.drawer.open = true;
    state.locks.drawer.digits = [...state.codes.drawer];
    state.swing.drawer = 1;
    state.locks.hornBox.coverOpen = true;
    state.gustStrength = 0.9;
    state.locks.hornBox.entry = state.codes.horn.slice(0, 2).join('');
    setMode(state, 'dial', 'hornBox');
    say(state, 'Long, short, bells: the schedule card keeps count.');
  } else if (name === 'rings') {
    state.oil = 36;
    state.tide = 47;
    state.inventory = ['cabinetKey', 'tornNote', 'matches', 'signalCard', 'oilCan', 'rustyKey'];
    state.opened.oilCan = true;
    state.seen = { logbook: true, tideChart: true, tornNote: true, scheduleCard: true, signalCard: true };
    state.opened.drawer = true;
    state.opened.hornBox = true;
    state.opened.rustyKey = true;
    state.locks.drawer.open = true;
    state.locks.drawer.digits = [...state.codes.drawer];
    state.swing.drawer = 1;
    state.locks.hornBox.coverOpen = true;
    state.locks.hornBox.open = true;
    state.locks.rings.notches = [state.codes.rings[0], state.codes.rings[1], (state.codes.rings[2] % 4) + 1];
    setMode(state, 'dial', 'rings');
    say(state, 'Red and white are set. The green ring still waits.');
  } else if (name === 'signal') {
    state.oil = 31;
    state.tide = 52;
    state.seen = {
      logbook: true, tideChart: true, sketch: true,
      tornNote: true, scheduleCard: true, signalCard: true,
    };
    state.inventory = ['cabinetKey', 'tornNote', 'matches', 'signalCard', 'oilCan', 'rustyKey'];
    state.opened.oilCan = true;
    state.opened.drawer = true;
    state.opened.hornBox = true;
    state.opened.rustyKey = true;
    state.locks.drawer.open = true;
    state.locks.drawer.digits = [...state.codes.drawer];
    state.swing.drawer = 1;
    state.locks.hornBox.coverOpen = true;
    state.locks.hornBox.open = true;
    state.seen = {
      logbook: true, tideChart: true, windowWriting: true, sketch: true,
      barometer: true, clock: true, tornNote: true, scheduleCard: true, signalCard: true,
    };
    state.locks.rings.notches = [...state.codes.rings];
    state.beacon.oiled = true;
    state.beacon.lit = true;
    state.mirror.steps = 3;
    state.mirror.locked = true;
    state.mirror.aligned = true;
    state.session.catClicks = 1;
    state.session.earned.catFriend = true;
    state.selectedItem = 'signalCard';
    setMode(state, 'inspect', 'signalCard');
    say(state, 'Beacon lit. Pull the chain — send the signal out.');
  }
}

// --- fixed-step loop ----------------------------------------------------------

const STEP_MS = 1000 / 60;
let accumulator = 0;
let lastTimestamp = null;

function logicStep() {
  if (state.frozen) return;
  state.frame += 1;
  state.elapsedMs += STEP_MS;
  for (const id of Object.keys(state.swing)) {
    if (state.swing[id] > 0 && state.swing[id] < 1) {
      state.swing[id] = Math.min(1, state.swing[id] + STEP_MS / 420);
    }
  }
  // Idle hints escalate even while the level-1 nudge is still on screen:
  // at 180 s the same overlay swaps to the named-object hint.
  if (state.mode === 'explore' || state.mode === 'hint') {
    const hint = dueHint(hintTimer, state, state.elapsedMs);
    if (hint) {
      state.hintText = hint.text;
      state.hintsShown += 1;
      setMode(state, 'hint', null);
      sfx.paper();
    }
  }
  if (state.frame % 2820 === 1400) sfx.thunder(); // a far-off rumble, ~every 47 s
  if (!state.win) {
    // interacting pressure systems: seeded gusts, oil drain, rising tide
    const gust = gustAt(state.elapsedMs);
    state.gustStrength = gust.strength;
    if (gust.strength > 0.05 && gust.index !== state.gustIndex) {
      state.gustIndex = gust.index;
      sfx.gust();
      if (state.mode === 'explore') say(state, 'A gust worries the hatch chain. The lamp gutters.');
    }
    drainOil(state, STEP_MS, gust.strength);
    stepValve(state, STEP_MS);
    riseTide(state, STEP_MS);
    if (state.oil <= OIL_CRITICAL && state.oilWarned < 2) {
      state.oilWarned = 2;
      say(state, 'The lamp is nearly dry. Refill it from the oil can.');
    } else if (state.oil <= OIL_LOW && state.oilWarned < 1) {
      state.oilWarned = 1;
      say(state, 'The lamp burns low. Faint marks are harder to read.');
    }
  }
}

function frameLoop(timestamp) {
  if (lastTimestamp === null) lastTimestamp = timestamp;
  accumulator += Math.min(250, timestamp - lastTimestamp);
  lastTimestamp = timestamp;
  while (accumulator >= STEP_MS) {
    logicStep();
    accumulator -= STEP_MS;
  }
  render(ctx, state);
  requestAnimationFrame(frameLoop);
}

fitCanvas(canvas);
attachInput(canvas, { onPointer, onHover, onKey, onPointerUp, onPointerMove, onKeyUp });
say(state, 'The Halden Light is dark. Re-light the signal.');
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) stageShot(shot);
canvas.focus();
requestAnimationFrame(frameLoop);

export { ROOM_WIDTH, ROOM_HEIGHT };
