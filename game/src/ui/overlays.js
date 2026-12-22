// overlays.js — close-up panels: inspect views for clues, the three lock dials,
// the hint card and the win screen. Button geometry lives here so drawing and
// input hit-testing can never disagree.

import { PALETTE, fillRR, paperSheet, plaque, text } from '../scene/paint.js';
import { drawTideChart, drawScheduleCard, drawKeypad, drawRings, drawItemIcon } from '../scene/render.js';
import { RING_NAMES } from '../puzzles/locks.js';
import { clueProgress } from '../puzzles/clueGraph.js';
import { drawJournal, JOURNAL_TABS } from './journal.js';
import { ringsCorrect } from '../puzzles/locks.js';
import { hornCooldownLeft, hornSounding } from '../systems/fogHorn.js';
import { keeperGrade } from '../systems/grade.js';
import { tideWord } from '../systems/tideStorm.js';
import { numberWord as word } from '../systems/seededCodes.js';
import { medalCount, MEDALS } from '../systems/medals.js';
import { MIRROR_STEPS, MIRROR_TARGET_STEPS, beamOnPlate } from '../puzzles/mirror.js';

const PANEL = { x: 330, y: 80, w: 620, h: 516 };

// The keypad and drawer dials get narrower panels so the lock fills the frame
// instead of floating in dead margin; every panel stays centred on x=640.
export function panelRect(state) {
  if (state.mode === 'dial' && state.overlay === 'hornBox') return { x: 400, y: 80, w: 480, h: 516 };
  if (state.mode === 'dial' && state.overlay === 'drawer') return { x: 360, y: 80, w: 560, h: 516 };
  return PANEL;
}

export function overlayButtons(state) {
  if (state.mode === 'explore') return [];
  const buttons = [];
  if (state.mode === 'win') {
    buttons.push({ id: 'restart', x: 520, y: 496, w: 240, h: 56, label: 'PLAY AGAIN' });
    return buttons;
  }
  const panel = panelRect(state);
  buttons.push({ id: 'close', x: panel.x + panel.w - 58, y: panel.y + 14, w: 44, h: 44, label: '✕' });
  if (state.mode === 'dial' && state.overlay === 'drawer') {
    for (let i = 0; i < 3; i++) {
      const cx = 490 + i * 150;
      buttons.push({ id: `wheel-up-${i}`, x: cx - 44, y: 196, w: 88, h: 48, label: '▲' });
      buttons.push({ id: `wheel-down-${i}`, x: cx - 44, y: 384, w: 88, h: 48, label: '▼' });
    }
    buttons.push({ id: 'try-drawer', x: 520, y: 452, w: 240, h: 58, label: 'TRY THE LOCK' });
  }
  if (state.mode === 'dial' && state.overlay === 'hornBox') {
    buttons.push(...keypadButtons(490, 186, 300, 330, 1.1));
  }
  if (state.mode === 'dial' && state.overlay === 'rings') {
    buttons.push({ id: 'pull-chain', x: 726, y: 446, w: 196, h: 60, label: 'PULL CHAIN' });
  }
  if (state.mode === 'dial' && state.overlay === 'mirror') {
    buttons.push({ id: 'mirror-left', x: 440, y: 490, w: 120, h: 52, label: '◀ TILT' });
    buttons.push({ id: 'mirror-lock', x: 580, y: 490, w: 140, h: 52, label: 'LOCK IT' });
    buttons.push({ id: 'mirror-right', x: 740, y: 490, w: 120, h: 52, label: 'TILT ▶' });
  }
  if (state.mode === 'inspect' && state.overlay === 'journal') {
    buttons.push(...JOURNAL_TABS);
  }
  if (state.mode === 'inspect' && state.overlay === 'hornOpen') {
    buttons.push({ id: 'sound-horn', x: 500, y: 452, w: 280, h: 56, label: 'SOUND OLD BELL' });
  }
  return buttons;
}

function keypadButtons(x, y, w, h, scale) {
  const pad = 10 * scale + 4;
  const kw = (w - pad * 2 - 12) / 3;
  const kh = (h - pad * 2 - (34 * scale + 8) - 18) / 4;
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'E'];
  return keys.map((key, i) => ({
    id: `key-${key}`,
    x: x + pad + (i % 3) * (kw + 6),
    y: y + pad + 34 * scale + 14 + Math.floor(i / 3) * (kh + 5),
    w: kw, h: kh, label: key,
  }));
}

// Which ring (0 red, 1 white, 2 green) a point on the close-up dial belongs to.
export function ringAt(x, y) {
  const cx = 522, cy = 340;
  const dist = Math.hypot(x - cx, y - cy);
  const radii = [140 * 0.88, 140 * 0.63, 140 * 0.38];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(dist - radii[i]) <= 140 * 0.13) return i;
  }
  return -1;
}

export function drawOverlay(ctx, state) {
  if (state.mode === 'explore') return;
  ctx.fillStyle = 'rgba(7,11,17,0.82)';
  ctx.fillRect(0, 56, 1280, 592);
  if (state.beacon.lit && state.mode !== 'win') {
    // beacon light spilling gold around the panel: the final moment
    const spill = ctx.createRadialGradient(640, 120, 40, 640, 200, 560);
    spill.addColorStop(0, 'rgba(255,214,110,0.5)');
    spill.addColorStop(0.55, 'rgba(255,180,70,0.16)');
    spill.addColorStop(1, 'rgba(255,160,50,0)');
    ctx.fillStyle = spill;
    ctx.fillRect(0, 56, 1280, 592);
    ctx.fillStyle = 'rgba(255,226,150,0.20)';
    ctx.beginPath();
    ctx.moveTo(700, 56); ctx.lineTo(790, 56); ctx.lineTo(940, 648); ctx.lineTo(550, 648);
    ctx.closePath(); ctx.fill();
  }
  if (state.mode === 'win') return drawWin(ctx, state);
  if (state.mode === 'hint') return drawHint(ctx, state);
  drawPanel(ctx, state);
  if (state.mode === 'inspect') drawInspect(ctx, state);
  if (state.mode === 'dial' && state.overlay === 'mirror') drawMirrorDial(ctx, state);
  else if (state.mode === 'dial') drawDial(ctx, state);
  for (const b of overlayButtons(state)) {
    if (b.id === 'close') {
      fillRR(ctx, b.x, b.y, b.w, b.h, 10, '#7a2e28', PALETTE.brass, 2);
      text(ctx, '✕', b.x + b.w / 2, b.y + b.h / 2 + 1, 22, '#ffffff', 'center', 700, 'Verdana, sans-serif');
    }
  }
}

function drawPanel(ctx, state) {
  const p = panelRect(state);
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 12;
  const grad = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
  grad.addColorStop(0, '#3d2c18');
  grad.addColorStop(1, '#2a1d10');
  fillRR(ctx, p.x, p.y, p.w, p.h, 16, grad, PALETTE.brass, 3);
  ctx.shadowColor = 'transparent';
  fillRR(ctx, p.x + 12, p.y + 12, p.w - 24, p.h - 24, 12, null, 'rgba(201,151,63,0.4)', 1.6);
  // corner rivets with screw slots
  for (const [rx, ry] of [[p.x + 26, p.y + 26], [p.x + p.w - 26, p.y + 26],
    [p.x + 26, p.y + p.h - 26], [p.x + p.w - 26, p.y + p.h - 26]]) {
    const rivet = ctx.createRadialGradient(rx - 2, ry - 2, 1, rx, ry, 8);
    rivet.addColorStop(0, '#e3b65c');
    rivet.addColorStop(1, '#8a6420');
    ctx.fillStyle = rivet;
    ctx.beginPath(); ctx.arc(rx, ry, 7.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(rx, ry, 7.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(rx - 4.5, ry + 2); ctx.lineTo(rx + 4.5, ry - 2); ctx.stroke();
  }
  drawProgressStrip(ctx, state, p);
}

// Bottom strip of every panel: lock pips + clue count, so progress is always visible.
function drawProgressStrip(ctx, state, p) {
  const ruleY = p.y + p.h - 40;
  ctx.strokeStyle = 'rgba(201,151,63,0.45)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(p.x + 36, ruleY); ctx.lineTo(p.x + p.w - 36, ruleY); ctx.stroke();
  const y = ruleY + 20;
  // Lock 3 ticks as soon as the rings are correctly set, matching the banner.
  const locks = [state.locks.drawer.open, state.locks.hornBox.open,
    state.locks.rings.open || ringsCorrect(state)];
  if (p.w >= 560) text(ctx, 'LOCKS', 640 - 178, y + 1, 13, '#cbb98a', 'right', 700, 'Verdana, sans-serif');
  locks.forEach((open, i) => {
    const cx = 640 - 158 + i * 30;
    ctx.fillStyle = open ? PALETTE.green : '#5a4632';
    ctx.beginPath(); ctx.arc(cx, y, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(cx, y, 10, 0, Math.PI * 2); ctx.stroke();
    text(ctx, open ? '✓' : String(i + 1), cx, y + 1, 11.5, '#ffffff', 'center', 700, 'Verdana, sans-serif');
  });
  const { found, total } = clueProgress(state);
  text(ctx, `CLUES ${found}/${total}`, 640 - 6, y + 1, 16.5, '#e3b65c', 'center', 700, 'Verdana, sans-serif');
  for (let i = 0; i < total; i++) {
    ctx.fillStyle = i < found ? PALETTE.green : 'rgba(247,236,210,0.22)';
    ctx.beginPath(); ctx.arc(640 + 52 + i * 16, y, 5.6, 0, Math.PI * 2); ctx.fill();
  }
  // depth on every panel: medals earned + the night seed that dealt the codes
  if (p.w >= 560) {
    text(ctx, `★ ${medalCount(state)}/${MEDALS.length} · #${state.seed}`,
      p.x + p.w - 36, y + 1, 14.5, '#ffd982', 'right', 700, 'Verdana, sans-serif');
  }
}

function panelTitle(ctx, title, sub) {
  text(ctx, title, 640, PANEL.y + 42, 32, '#f7ecd2', 'center', 700);
  if (sub) text(ctx, sub, 640, PANEL.y + 76, 17.5, '#cbb98a', 'center', 400);
}

function bodyLines(ctx, lines, y, size = 20, colour = '#e8d9ae') {
  lines.forEach((line, i) => text(ctx, line, 640, y + i * (size + 11), size, colour, 'center'));
}


// Deduction rail beside the tide chart: the clue chain as lit nodes, so the
// journal's depth is visible in the close-up shot itself.
function drawDeductionRail(ctx, state, x, y) {
  const nodes = [
    ['logbook', 'Logbook'], ['tideChart', 'Tide tick'], ['windowWriting', 'Window'],
    ['sketch', 'Sketch'], ['barometer', 'Barometer'], ['clock', 'Clock'],
    ['tornNote', 'Torn note'], ['scheduleCard', 'Schedule'], ['signalCard', 'Signal'],
  ];
  text(ctx, 'DEDUCTION', x + 66, y + 6, 17, '#ffd982', 'center', 700, 'Verdana, sans-serif');
  text(ctx, `SEED #${state.seed}`, x + 66, y + 30, 14, '#9fd8c9', 'center', 700, 'Verdana, sans-serif');
  nodes.forEach(([id, label], i) => {
    const ny = y + 62 + i * 34;
    const lit = Boolean(state.seen[id]);
    if (i > 0) {
      ctx.strokeStyle = lit ? 'rgba(255,217,130,0.9)' : 'rgba(247,236,210,0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + 16, ny - 34 + 11); ctx.lineTo(x + 16, ny - 11); ctx.stroke();
    }
    ctx.fillStyle = lit ? '#ffd982' : 'rgba(247,236,210,0.18)';
    ctx.strokeStyle = lit ? '#8a6420' : 'rgba(201,151,63,0.5)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x + 16, ny, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (lit) text(ctx, '✓', x + 16, ny + 1, 13, '#33230a', 'center', 700, 'Verdana, sans-serif');
    text(ctx, label, x + 38, ny + 1, 16.5, lit ? '#f7ecd2' : 'rgba(232,217,174,0.45)', 'left', lit ? 700 : 400);
  });
}

function drawInspect(ctx, state) {
  switch (state.overlay) {
    case 'journal':
      drawJournal(ctx, state, PANEL);
      break;
    case 'tideChart':
      panelTitle(ctx, 'TIDE CHART', 'One row carries a faint pencil tick.');
      drawTideChart(ctx, 398, 182, 340, 356, true, 1, state.codes);
      drawDeductionRail(ctx, state, 766, 182);
      break;
    case 'scheduleCard':
      panelTitle(ctx, 'SCHEDULE CARD', 'Taped beside Old Bell, in Ansel\'s hand.');
      drawScheduleCard(ctx, 478, 186, 324, 352, true, state.codes);
      break;
    case 'signalCard':
      panelTitle(ctx, 'SIGNAL CARD', 'The Halden Light flash pattern, drawn by hand.');
      drawSignalCard(ctx, 402, 180, 476, 358, state.codes);
      break;
    case 'tornNote':
      panelTitle(ctx, 'TORN NOTE', 'Found in the desk drawer.');
      paperSheet(ctx, 442, 200, 396, 300, -0.015);
      bodyLines(ctx, ['\u201cThe Old Bell keeps count \u2014', 'long blasts first, then short', 'ones, then bells.\u201d', '', '\u2014 A. Vire'], 282, 25, '#4a3a22');
      break;
    case 'logbook':
      panelTitle(ctx, 'KEEPER\'S LOGBOOK', 'Ansel Vire\'s entries, the last one tonight.');
      paperSheet(ctx, 412, 186, 456, 352, 0.01);
      bodyLines(ctx, [
        'Night 3 \u2014 \u201cBarometer falling. Old Bell',
        `tested at dusk: ${word(state.codes.horn[0])} long, ${word(state.codes.horn[1])} short,`,
        `${word(state.codes.horn[2])} bells. The card by the horn is true.\u201d`,
        '',
        'Night 4 \u2014 \u201cLamp dark. Door jammed by',
        'the storm. Rings from the signal card, oil',
        'the pedestal, light it, tilt the mirror to',
        'its frame note, then pull the chain.\u201d',
        'The lenses go in the order Old Bell rings',
        'them: long, short, bell.',
        '\u2014 Ansel Vire, keeper',
      ], 218, 19.5, '#4a3a22');
      break;
    case 'barometer':
      panelTitle(ctx, 'BAROMETER', 'The needle is pinned under STORM.');
      drawBarometerClose(ctx, 640, 322, 108);
      bodyLines(ctx, [
        'It has not moved in an hour, and Ansel\'s pencil',
        'line sits exactly under the needle: he marked',
        'the worst night he had seen. This is that night.',
      ], 478, 19);
      break;
    case 'sketch':
      panelTitle(ctx, 'FRAMED SKETCH', 'The Halden Light, drawn from the rocks below.');
      drawSketchClose(ctx, 640, 330);
      bodyLines(ctx, [
        'Three bands, top to bottom: red, white, green \u2014',
        'the hatch rings wear the same colours, in order.',
      ], 486, 19);
      break;
    case 'window':
      panelTitle(ctx, 'STORM WINDOW', 'Rain, black water, and no light answering.');
      if (state.seen.windowWriting) {
        // Ansel's finger-writing, wiped clear of the mist
        fillRR(ctx, 452, 196, 376, 168, 14, 'rgba(34,70,90,0.85)', 'rgba(201,151,63,0.7)', 2);
        ctx.save();
        ctx.translate(640, 280);
        ctx.rotate(-0.04);
        text(ctx, 'oil before flame.', 0, -20, 34, '#f2fafc', 'center', 600);
        text(ctx, '— A.', 92, 26, 26, '#dceef4', 'center', 600);
        ctx.restore();
        bodyLines(ctx, [
          'Written in the mist with one finger,',
          'for whoever kept the next watch.',
          '',
          `Tide ${Math.round(state.tide)}% (${tideWord(state.tide).toLowerCase()}) and rising.`,
        ], 410, 19.5);
      } else {
        bodyLines(ctx, [
          'Somewhere out there a ship is',
          'feeling for the rocks in the dark.',
          '',
          'Mist has fogged the lower pane.',
          'Wipe it clear — click the window.',
          '',
          `Tide ${Math.round(state.tide)}% (${tideWord(state.tide).toLowerCase()}) and rising.`,
        ], 300, 20);
      }
      break;
    case 'lamp':
      panelTitle(ctx, 'OIL LAMP', 'The only light left in the room.');
      bodyLines(ctx, [
        `Oil ${Math.round(state.oil)}%. It burns ${state.oil > 25 ? 'steady' : 'low and guttering'}.`,
        'Gusts make it drink faster. The can',
        'on the crate refills it: select the can,',
        'then click the lamp.',
      ], 300, 20);
      break;
    case 'clock':
      panelTitle(ctx, 'WALL CLOCK', 'Eleven forty-seven, and crawling.');
      drawClockClose(ctx, 640, 322, 104, state);
      bodyLines(ctx, [
        'The tick slows whenever a lock is close',
        'to opening \u2014 Ansel swore by it, and the',
        'logbook margin is full of little tick marks.',
      ], 478, 19);
      break;
    case 'door':
      panelTitle(ctx, 'JAMMED DOOR', 'Swollen shut by the storm.');
      bodyLines(ctx, [
        'It will not move. The way out',
        'is up, through the lantern hatch.',
        '',
        `Seawater seeps under it: tide ${Math.round(state.tide)}%.`,
        state.tide >= 100 ? 'High tide. The grade is capped, but the way up is open.' : 'High tide will not stop you; it only caps the keeper grade.',
      ], 300, 20);
      break;
    case 'drawerOpen':
      panelTitle(ctx, 'DESK DRAWER', 'Open. A brass key, a torn note, and storm matches.');
      drawItemIcon(ctx, 'cabinetKey', 500, 340, 2.6);
      drawItemIcon(ctx, 'tornNote', 640, 340, 2.4);
      drawItemIcon(ctx, 'matches', 778, 340, 2.6);
      text(ctx, 'cabinet key', 500, 412, 16, '#cbb98a', 'center', 700);
      text(ctx, 'torn note', 640, 412, 16, '#cbb98a', 'center', 700);
      text(ctx, 'matches', 778, 412, 16, '#cbb98a', 'center', 700);
      break;
    case 'hornOpen': {
      panelTitle(ctx, 'FOG-HORN BOX', 'Open. The signal card was folded inside.');
      drawItemIcon(ctx, 'signalCard', 640, 316, 3.0);
      const cooling = hornCooldownLeft(state);
      const sounding = hornSounding(state);
      for (const b of overlayButtons(state)) {
        if (b.id !== 'sound-horn') continue;
        fillRR(ctx, b.x, b.y, b.w, b.h, 12,
          sounding || cooling > 0 ? '#5a4632' : PALETTE.green, '#ffd982', 2.5);
        text(ctx, sounding ? 'OLD BELL SOUNDS…' : cooling > 0
          ? `OLD BELL RESTS · ${Math.ceil(cooling / 1000)}s` : 'SOUND OLD BELL',
        b.x + b.w / 2, b.y + b.h / 2 + 1, 20, '#ffffff', 'center', 700, 'Verdana, sans-serif');
      }
      text(ctx, `${state.codes.horn[0]} long · ${state.codes.horn[1]} short · ${state.codes.horn[2]} bells — hear the signal back (B).`, 640, 432, 16, '#a8936a', 'center');
      break;
    }
    default:
      panelTitle(ctx, 'EXAMINE', '');
  }
}

// Close-up barometer: brass case, STORM arc, needle on Ansel's pencil line.
function drawBarometerClose(ctx, cx, cy, r) {
  ctx.fillStyle = '#5d3a1e';
  ctx.beginPath(); ctx.arc(cx, cy, r + 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#38220e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r + 14, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i <= 20; i++) {
    const a = Math.PI * 0.75 + (i / 20) * Math.PI * 1.5;
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = i % 5 === 0 ? 3 : 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.86, cy + Math.sin(a) * r * 0.86);
    ctx.lineTo(cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95);
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + 0.04 * Math.PI * 1.5;
  ctx.strokeStyle = PALETTE.red; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needle) * r * 0.82, cy + Math.sin(needle) * r * 0.82); ctx.stroke();
  ctx.lineCap = 'butt';
  const labels = ['STORM', 'RAIN', 'CHANGE', 'FAIR', 'DRY'];
  labels.forEach((label, i) => {
    const a = Math.PI * 0.75 + (i / 4) * Math.PI * 1.5;
    text(ctx, label, cx + Math.cos(a) * r * 0.68, cy + Math.sin(a) * r * 0.68,
      i === 0 ? 18 : 15, i === 0 ? PALETTE.red : '#4a3a22', 'center', 700);
  });
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.stroke();
}

// Close-up sketch: the tower with its red, white and green bands.
function drawSketchClose(ctx, cx, cy) {
  fillRR(ctx, cx - 118, cy - 142, 236, 252, 6, '#4c2f16', '#2c1a0a', 4);
  paperSheet(ctx, cx - 104, cy - 128, 208, 224);
  const bands = [PALETTE.red, PALETTE.white, PALETTE.green];
  bands.forEach((colour, i) => {
    const top = cy - 52 + i * 42;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(cx - 34 + i * 5, top + 42);
    ctx.lineTo(cx - 29 + i * 5, top);
    ctx.lineTo(cx + 29 - i * 5, top);
    ctx.lineTo(cx + 34 - i * 5, top + 42);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(60,74,85,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  });
  fillRR(ctx, cx - 22, cy - 84, 44, 32, 3, '#3c4a55');
  ctx.fillStyle = '#ffd982';
  ctx.beginPath(); ctx.arc(cx, cy - 68, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - 28, cy - 84); ctx.lineTo(cx, cy - 106); ctx.lineTo(cx + 28, cy - 84);
  ctx.closePath(); ctx.fillStyle = '#3c4a55'; ctx.fill();
  ctx.strokeStyle = 'rgba(60,74,85,0.75)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(cx - 88, cy + 84 + i * 0);
    ctx.quadraticCurveTo(cx - 44, cy + 72, cx, cy + 84);
    ctx.quadraticCurveTo(cx + 44, cy + 96, cx + 88, cy + 84);
    ctx.stroke();
    break;
  }
  text(ctx, 'red \u00b7 white \u00b7 green', cx, cy + 128, 16, '#cbb98a', 'center', 700);
}

// Close-up wall clock, stopped near midnight, second hand crawling.
function drawClockClose(ctx, cx, cy, r, state) {
  ctx.fillStyle = '#4c2f16';
  ctx.beginPath(); ctx.arc(cx, cy, r + 14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#2c1a0a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r + 14, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    text(ctx, String(i), cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8,
      19, PALETTE.ink, 'center', 700);
  }
  const mins = 47 + state.elapsedMs / 60000;
  const hourA = ((11 + mins / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minA = (mins / 60) * Math.PI * 2 - Math.PI / 2;
  const secA = ((state.elapsedMs / 1000) % 60) / 60 * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = PALETTE.ink; ctx.lineCap = 'round';
  ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hourA) * r * 0.52, cy + Math.sin(hourA) * r * 0.52); ctx.stroke();
  ctx.lineWidth = 5.5; ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(minA) * r * 0.76, cy + Math.sin(minA) * r * 0.76); ctx.stroke();
  ctx.strokeStyle = PALETTE.red; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(secA) * r * 0.86, cy + Math.sin(secA) * r * 0.86); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(cx, cy, 9, 0, Math.PI * 2); ctx.fill();
}

export function drawSignalCard(ctx, x, y, w, h, codes) {
  paperSheet(ctx, x, y, w, h, -0.008);
  text(ctx, 'HALDEN LIGHT', x + w / 2, y + 42, 27, PALETTE.ink, 'center', 700);
  text(ctx, 'flash pattern · one group per ring', x + w / 2, y + 72, 16.5, '#6b5230', 'center');
  const rows = [
    { colour: PALETTE.red, label: 'long', count: codes.rings[0], kind: 'bar' },
    { colour: PALETTE.white, label: 'short', count: codes.rings[1], kind: 'dot' },
    { colour: PALETTE.green, label: 'bell', count: codes.rings[2], kind: 'bell' },
  ];
  rows.forEach((row, i) => {
    const ry = y + 118 + i * 68;
    ctx.fillStyle = row.colour;
    ctx.beginPath(); ctx.arc(x + 58, ry, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + 58, ry, 17, 0, Math.PI * 2); ctx.stroke();
    text(ctx, row.label, x + 88, ry, 19, '#4a3a22', 'left', 700);
    for (let n = 0; n < row.count; n++) {
      const gx = x + 196 + n * 66;
      if (row.kind === 'bar') fillRR(ctx, gx, ry - 10, 48, 20, 9, row.colour, '#5e4212', 1.6);
      else if (row.kind === 'dot') {
        // white flash, outlined so it reads on the cream card
        ctx.fillStyle = row.colour;
        ctx.beginPath(); ctx.arc(gx + 24, ry, 13, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(gx + 24, ry, 13, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = row.colour;
        ctx.beginPath();
        ctx.moveTo(gx + 10, ry + 14); ctx.quadraticCurveTo(gx + 12, ry - 14, gx + 24, ry - 16);
        ctx.quadraticCurveTo(gx + 36, ry - 14, gx + 38, ry + 14);
        ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.arc(gx + 24, ry + 18, 5, 0, Math.PI * 2); ctx.fill();
      }
    }
  });
  text(ctx, 'Legend: long flash = red ring · short = white · bell = green.', x + w / 2, y + h - 48, 17, '#4a3a22', 'center', 700);
  text(ctx, 'Count the flashes in each group: that is the notch.', x + w / 2, y + h - 22, 17, '#4a3a22', 'center');
}

function drawDial(ctx, state) {
  if (state.overlay === 'drawer') {
    panelTitle(ctx, 'LOCK 1 · ROTARY DIAL', 'Turn each wheel. Night, tide, hour — in that order.');
    state.locks.drawer.digits.forEach((d, i) => {
      const cx = 490 + i * 150;
      const grad = ctx.createLinearGradient(0, 252, 0, 376);
      grad.addColorStop(0, '#4a3520'); grad.addColorStop(0.5, '#2a1d12'); grad.addColorStop(1, '#4a3520');
      fillRR(ctx, cx - 56, 252, 112, 124, 14, grad, PALETTE.brass, 3);
      text(ctx, String((d + 9) % 10), cx, 276, 30, 'rgba(247,236,210,0.4)', 'center', 700, 'Verdana, sans-serif');
      text(ctx, String(d), cx, 320, 72, '#ffd982', 'center', 700, 'Verdana, sans-serif');
      text(ctx, String((d + 1) % 10), cx, 364, 30, 'rgba(247,236,210,0.4)', 'center', 700, 'Verdana, sans-serif');
    });
    for (const b of overlayButtons(state)) {
      if (b.id.startsWith('wheel-')) {
        fillRR(ctx, b.x, b.y, b.w, b.h, 10, '#2e5a5c', PALETTE.brass, 2);
        text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 24, '#f7ecd2', 'center', 700, 'Verdana, sans-serif');
      }
      if (b.id === 'try-drawer') {
        fillRR(ctx, b.x, b.y, b.w, b.h, 12, PALETTE.green, '#ffd982', 2.5);
        text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 21, '#ffffff', 'center', 700, 'Verdana, sans-serif');
      }
    }
    text(ctx, `attempts ${state.locks.drawer.attempts} · wrong tries cost nothing`, 640, 532, 17, '#cbb98a', 'center');
  }
  if (state.overlay === 'hornBox') {
    panelTitle(ctx, 'LOCK 2 · KEYPAD', 'Old Bell keeps count: long, then short, then bells.');
    drawKeypad(ctx, 490, 186, 300, 330, state.locks.hornBox.entry, 1.1);
    text(ctx, `attempts ${state.locks.hornBox.attempts} · C clears · ↵ submits`, 640, 536, 17, '#cbb98a', 'center');
  }
  if (state.overlay === 'rings') {
    panelTitle(ctx, 'LOCK 3 · HATCH RINGS', 'Click a ring to turn its marker to the next notch.');
    drawRings(ctx, 522, 340, 140, state.locks.rings.notches, -1, true);
    RING_NAMES.forEach((name, i) => {
      const ry = 246 + i * 62;
      ctx.fillStyle = [PALETTE.red, PALETTE.white, PALETTE.green][i];
      ctx.beginPath(); ctx.arc(716, ry, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(716, ry, 15, 0, Math.PI * 2); ctx.stroke();
      text(ctx, `${name} ring`, 742, ry, 20, '#f7ecd2', 'left', 700);
      text(ctx, `notch ${state.locks.rings.notches[i]}`, 742, ry + 26, 16.5, '#cbb98a', 'left');
    });
    for (const b of overlayButtons(state)) {
      if (b.id === 'pull-chain') {
        fillRR(ctx, b.x, b.y, b.w, b.h, 12, PALETTE.green, '#ffd982', 2.5);
        text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 20, '#ffffff', 'center', 700, 'Verdana, sans-serif');
      }
    }
    const steps = [
      ['rings set', ringsCorrect(state)],
      ['pedestal oiled', state.beacon.oiled],
      ['beacon lit', state.beacon.lit],
      ['mirror aligned', state.mirror.aligned],
    ];
    // final-sequence checklist as one row under the dial: rings, oil, light
    // Spacing keeps the last label ("mirror aligned") inside the panel
    // (right edge 950) with clear padding.
    steps.forEach(([label, done], i) => {
      const cx = 380 + i * 138;
      const ry = 528;
      ctx.fillStyle = done ? PALETTE.green : '#5a4632';
      ctx.beginPath(); ctx.arc(cx, ry, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(cx, ry, 11, 0, Math.PI * 2); ctx.stroke();
      text(ctx, done ? '✓' : String(i + 1), cx, ry + 1, 12.5, '#ffffff', 'center', 700, 'Verdana, sans-serif');
      text(ctx, label, cx + 18, ry, 15.5, done ? '#ffd982' : '#cbb98a', 'left', 700);
    });
  }
}

function drawMirrorDial(ctx, state) {
  panelTitle(ctx, 'BRASS MIRROR', 'Tilt it with ◀ ▶ until the beam strikes the sensor plate. Enter locks it.');
  const cx = 640, cy = 300;
  const tilt = (state.mirror.steps - MIRROR_TARGET_STEPS) * 0.09;
  // incoming beam from the lamp, reflected beam to plate or wide of it
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(255,224,150,0.5)'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(420, 210); ctx.lineTo(cx - 30, cy - 10); ctx.stroke();
  const onPlate = beamOnPlate(state);
  ctx.strokeStyle = onPlate ? 'rgba(255,236,175,0.95)' : 'rgba(255,224,150,0.4)';
  ctx.lineWidth = onPlate ? 11 : 7;
  const miss = (state.mirror.steps - MIRROR_TARGET_STEPS + MIRROR_STEPS) % MIRROR_STEPS;
  const signed = miss > MIRROR_STEPS / 2 ? miss - MIRROR_STEPS : miss;
  const tx = onPlate ? 640 : 640 + signed * 62;
  ctx.beginPath(); ctx.moveTo(cx + 10, cy + 16); ctx.lineTo(tx, 452); ctx.stroke();
  ctx.restore();
  // sensor plate sketch at the foot of the panel
  ctx.fillStyle = onPlate ? '#ffe9a8' : '#c9973f';
  ctx.beginPath(); ctx.ellipse(640, 456, 52, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(640, 456, 52, 14, 0, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'sensor plate', 716, 456, 15, '#cbb98a', 'left', 700);
  // the mirror itself, large
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);
  ctx.fillStyle = '#8a6420';
  ctx.beginPath(); ctx.ellipse(0, 0, 74, 98, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 0, 74, 98, 0, 0, Math.PI * 2); ctx.stroke();
  const glass = ctx.createLinearGradient(-56, -80, 56, 80);
  glass.addColorStop(0, onPlate ? '#fff3cf' : '#b9d2d8');
  glass.addColorStop(0.5, '#7fa3ad');
  glass.addColorStop(1, '#4c6a74');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, 0, 60, 84, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,216,0.8)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-32, 58); ctx.lineTo(24, -66); ctx.stroke();
  ctx.restore();
  // step pips: rest notch marked, current tilt lit (the target is not shown)
  for (let i = 0; i < MIRROR_STEPS; i++) {
    const px = 640 + (i - (MIRROR_STEPS - 1) / 2) * 34;
    ctx.fillStyle = i === state.mirror.steps ? '#ffd982' : 'rgba(247,236,210,0.2)';
    ctx.beginPath(); ctx.arc(px, 414, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(px, 414, 8, 0, Math.PI * 2); ctx.stroke();
    if (i === 0) text(ctx, 'rest', px, 433, 12.5, '#a8936a', 'center', 700, 'Verdana, sans-serif');
  }
  // Ansel's pencilled note on the frame, read up close
  paperSheet(ctx, 376, 196, 216, 74, -0.02);
  text(ctx, '“Three clicks sunward', 484, 222, 18, '#4a3a22', 'center', 600);
  text(ctx, 'from rest, then lock.” — A.', 484, 248, 18, '#4a3a22', 'center', 600);
  text(ctx, state.mirror.aligned ? 'Aligned — the plate drinks the light.'
    : onPlate ? 'The beam is on the plate. Lock it.'
      : 'The beam falls wide of the plate.',
  872, 300, 18, state.mirror.aligned ? '#ffd982' : '#e8d9ae', 'center', 700);
  for (const b of overlayButtons(state)) {
    if (!b.id.startsWith('mirror-')) continue;
    fillRR(ctx, b.x, b.y, b.w, b.h, 12, b.id === 'mirror-lock' ? PALETTE.green : '#2e5a5c', PALETTE.brass, 2.2);
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 19, '#ffffff', 'center', 700, 'Verdana, sans-serif');
  }
}

function drawHint(ctx, state) {
  fillRR(ctx, 340, 268, 600, 184, 16, 'rgba(26,18,10,0.97)', PALETTE.brass, 3);
  plaque(ctx, 640, 292, 'A QUIET NUDGE', 16);
  ctx.font = "italic 600 22px Georgia, serif";
  const words = state.hintText.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > 520 && line) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  if (line) lines.push(line);
  lines.forEach((l, i) => text(ctx, l, 640, 356 + i * 32, 22, '#f7ecd2', 'center', 600));
  text(ctx, 'click anywhere to keep looking', 640, 428, 15, '#a8936a', 'center');
}

function drawWin(ctx, state) {
  fillRR(ctx, 310, 118, 660, 464, 18, 'rgba(20,26,34,0.95)', PALETTE.brass, 3);
  text(ctx, 'THE SIGNAL GOES OUT', 640, 172, 38, '#ffd982', 'center', 700);
  bodyLines(ctx, [
    'The hatch swings wide. The Halden Light turns',
    'once, twice — and a ship answers in the storm.',
  ], 214, 19.5, '#e8d9ae');
  const grade = keeperGrade(state);
  // keeper grade medallion
  const med = ctx.createRadialGradient(452, 322, 8, 452, 330, 62);
  med.addColorStop(0, '#ffe9a8');
  med.addColorStop(1, '#a87c2c');
  ctx.fillStyle = med;
  ctx.beginPath(); ctx.arc(452, 330, 58, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.arc(452, 330, 58, 0, Math.PI * 2); ctx.stroke();
  text(ctx, grade.letter, 452, 322, 56, '#33230a', 'center', 700);
  text(ctx, 'KEEPER GRADE', 452, 360, 11, '#5e4212', 'center', 700, 'Verdana, sans-serif');
  text(ctx, `${grade.score} / 100`, 452, 412, 17, '#ffd982', 'center', 700, 'Verdana, sans-serif');
  grade.rows.forEach((row, i) => {
    const ry = 272 + i * 34;
    text(ctx, row.label, 548, ry, 17, '#cbb98a', 'left');
    text(ctx, row.value, 742, ry, 17, '#f7ecd2', 'right', 700, 'Verdana, sans-serif');
    fillRR(ctx, 756, ry - 7, 120, 13, 6, 'rgba(247,236,210,0.12)', 'rgba(201,151,63,0.6)', 1.2);
    const maxes = [30, 25, 15, 15, 15];
    const w = Math.max(0, Math.min(1, row.points / maxes[i])) * 116;
    if (w > 2) fillRR(ctx, 758, ry - 5, w, 9, 4, PALETTE.green);
  });
  if (grade.tideCapped) {
    text(ctx, 'High tide capped the grade at B.', 640, 452, 15.5, '#e8a13a', 'center', 700);
  }
  text(ctx, `Night seed #${state.seed} · medals ${medalCount(state)}/${MEDALS.length} · Play Again deals seed #${state.seed + 1}, new codes.`,
    640, 474, 15.5, '#a8936a', 'center', 700, 'Verdana, sans-serif');
  for (const b of overlayButtons(state)) {
    fillRR(ctx, b.x, b.y, b.w, b.h, 12, PALETTE.green, '#ffd982', 2.5);
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 21, '#ffffff', 'center', 700, 'Verdana, sans-serif');
  }
}
