// overlays.js — close-up panels: inspect views for clues, the three lock dials,
// the hint card and the win screen. Button geometry lives here so drawing and
// input hit-testing can never disagree.

import { PALETTE, fillRR, paperSheet, plaque, text } from '../scene/paint.js';
import { drawTideChart, drawScheduleCard, drawKeypad, drawRings, drawItemIcon } from '../scene/render.js';
import { RING_NAMES } from '../puzzles/locks.js';

const PANEL = { x: 330, y: 84, w: 620, h: 540 };

export function overlayButtons(state) {
  if (state.mode === 'explore') return [];
  const buttons = [];
  if (state.mode === 'win') {
    buttons.push({ id: 'restart', x: 520, y: 468, w: 240, h: 56, label: 'PLAY AGAIN' });
    return buttons;
  }
  buttons.push({ id: 'close', x: PANEL.x + PANEL.w - 58, y: PANEL.y + 14, w: 44, h: 44, label: '✕' });
  if (state.mode === 'dial' && state.overlay === 'drawer') {
    for (let i = 0; i < 3; i++) {
      const cx = 490 + i * 150;
      buttons.push({ id: `wheel-up-${i}`, x: cx - 44, y: 216, w: 88, h: 48, label: '▲' });
      buttons.push({ id: `wheel-down-${i}`, x: cx - 44, y: 404, w: 88, h: 48, label: '▼' });
    }
    buttons.push({ id: 'try-drawer', x: 520, y: 492, w: 240, h: 58, label: 'TRY THE LOCK' });
  }
  if (state.mode === 'dial' && state.overlay === 'hornBox') {
    buttons.push(...keypadButtons(520, 206, 240, 344, 1));
  }
  if (state.mode === 'dial' && state.overlay === 'rings') {
    buttons.push({ id: 'pull-chain', x: 726, y: 452, w: 196, h: 60, label: 'PULL CHAIN' });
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
  const cx = 522, cy = 356;
  const dist = Math.hypot(x - cx, y - cy);
  const radii = [150 * 0.88, 150 * 0.63, 150 * 0.38];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(dist - radii[i]) <= 150 * 0.13) return i;
  }
  return -1;
}

export function drawOverlay(ctx, state) {
  if (state.mode === 'explore') return;
  ctx.fillStyle = 'rgba(7,11,17,0.58)';
  ctx.fillRect(0, 56, 1280, 592);
  if (state.mode === 'win') return drawWin(ctx, state);
  if (state.mode === 'hint') return drawHint(ctx, state);
  drawPanel(ctx);
  if (state.mode === 'inspect') drawInspect(ctx, state);
  if (state.mode === 'dial') drawDial(ctx, state);
  for (const b of overlayButtons(state)) {
    if (b.id === 'close') {
      fillRR(ctx, b.x, b.y, b.w, b.h, 10, '#7a2e28', PALETTE.brass, 2);
      text(ctx, '✕', b.x + b.w / 2, b.y + b.h / 2 + 1, 22, '#ffffff', 'center', 700, 'Verdana, sans-serif');
    }
  }
}

function drawPanel(ctx) {
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 12;
  const grad = ctx.createLinearGradient(0, PANEL.y, 0, PANEL.y + PANEL.h);
  grad.addColorStop(0, '#3d2c18');
  grad.addColorStop(1, '#2a1d10');
  fillRR(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 16, grad, PALETTE.brass, 3);
  ctx.shadowColor = 'transparent';
  fillRR(ctx, PANEL.x + 12, PANEL.y + 12, PANEL.w - 24, PANEL.h - 24, 12, null, 'rgba(201,151,63,0.4)', 1.6);
}

function panelTitle(ctx, title, sub) {
  text(ctx, title, 640, PANEL.y + 44, 32, '#f7ecd2', 'center', 700);
  if (sub) text(ctx, sub, 640, PANEL.y + 78, 17.5, '#cbb98a', 'center', 400);
}

function bodyLines(ctx, lines, y, size = 20, colour = '#e8d9ae') {
  lines.forEach((line, i) => text(ctx, line, 640, y + i * (size + 11), size, colour, 'center'));
}

function drawInspect(ctx, state) {
  switch (state.overlay) {
    case 'tideChart':
      panelTitle(ctx, 'TIDE CHART', 'One row carries a faint pencil tick.');
      drawTideChart(ctx, 452, 196, 376, 400, true);
      break;
    case 'scheduleCard':
      panelTitle(ctx, 'SCHEDULE CARD', 'Taped beside Old Bell, in Ansel\'s hand.');
      drawScheduleCard(ctx, 478, 200, 324, 380, true);
      break;
    case 'signalCard':
      panelTitle(ctx, 'SIGNAL CARD', 'The Halden Light flash pattern, drawn by hand.');
      drawSignalCard(ctx, 402, 188, 476, 392);
      break;
    case 'tornNote':
      panelTitle(ctx, 'TORN NOTE', 'Found in the desk drawer.');
      paperSheet(ctx, 442, 216, 396, 300, -0.015);
      bodyLines(ctx, ['“The Old Bell keeps count —', 'long blasts first, then short', 'ones, then bells.”', '', '— A. Vire'], 300, 25, '#4a3a22');
      break;
    case 'logbook':
      panelTitle(ctx, 'KEEPER\'S LOGBOOK', 'Last entry, tonight, in a hurried hand.');
      paperSheet(ctx, 412, 206, 456, 360, 0.01);
      bodyLines(ctx, [
        '“Lamp dark. Door jammed by the storm.',
        'If I cannot reach the lantern room,',
        'the hatch rings must be set from',
        'the signal card, and the chain pulled.',
        'The room remembers everything',
        'I was too careful to write plainly.”',
        '', '— Ansel Vire, keeper',
      ], 268, 21.5, '#4a3a22');
      break;
    case 'barometer':
      panelTitle(ctx, 'BAROMETER', 'The needle is pinned under STORM.');
      bodyLines(ctx, ['It has not moved in an hour.', 'Whatever is coming, it is already here.'], 330, 21);
      break;
    case 'sketch':
      panelTitle(ctx, 'FRAMED SKETCH', 'The Halden Light, drawn from the rocks below.');
      bodyLines(ctx, ['Three bands on the tower:', 'red, white, green —', 'the same colours as the hatch rings.'], 330, 21);
      break;
    case 'window':
      panelTitle(ctx, 'STORM WINDOW', 'Rain, black water, and no light answering.');
      bodyLines(ctx, ['Somewhere out there a ship is', 'feeling for the rocks in the dark.'], 330, 21);
      break;
    case 'lamp':
      panelTitle(ctx, 'OIL LAMP', 'The only light left in the room.');
      bodyLines(ctx, ['It burns steady. Ansel kept it trimmed', 'even on the worst nights.'], 330, 21);
      break;
    case 'clock':
      panelTitle(ctx, 'WALL CLOCK', 'Eleven forty-seven, and crawling.');
      bodyLines(ctx, ['The tick slows whenever a lock', 'is close to opening. Or it feels that way.'], 330, 21);
      break;
    case 'door':
      panelTitle(ctx, 'JAMMED DOOR', 'Swollen shut by the storm.');
      bodyLines(ctx, ['It will not move. The way out', 'is up, through the lantern hatch.'], 330, 21);
      break;
    case 'drawerOpen':
      panelTitle(ctx, 'DESK DRAWER', 'Open. It held a brass key and a torn note.');
      drawItemIcon(ctx, 'cabinetKey', 560, 360, 2.6);
      drawItemIcon(ctx, 'tornNote', 716, 360, 2.4);
      break;
    case 'hornOpen':
      panelTitle(ctx, 'FOG-HORN BOX', 'Open. The signal card was folded inside.');
      drawItemIcon(ctx, 'signalCard', 640, 366, 3.2);
      break;
    default:
      panelTitle(ctx, 'EXAMINE', '');
  }
}

export function drawSignalCard(ctx, x, y, w, h) {
  paperSheet(ctx, x, y, w, h, -0.008);
  text(ctx, 'HALDEN LIGHT', x + w / 2, y + 42, 27, PALETTE.ink, 'center', 700);
  text(ctx, 'flash pattern · one group per ring', x + w / 2, y + 72, 16.5, '#6b5230', 'center');
  const rows = [
    { colour: PALETTE.red, label: 'long', count: 3, kind: 'bar' },
    { colour: '#8a7a52', label: 'short', count: 1, kind: 'dot' },
    { colour: PALETTE.green, label: 'bell', count: 4, kind: 'bell' },
  ];
  rows.forEach((row, i) => {
    const ry = y + 128 + i * 74;
    ctx.fillStyle = row.colour;
    ctx.beginPath(); ctx.arc(x + 58, ry, 17, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + 58, ry, 17, 0, Math.PI * 2); ctx.stroke();
    text(ctx, row.label, x + 88, ry, 19, '#4a3a22', 'left', 700);
    for (let n = 0; n < row.count; n++) {
      const gx = x + 196 + n * 66;
      if (row.kind === 'bar') fillRR(ctx, gx, ry - 10, 48, 20, 9, row.colour, '#5e4212', 1.6);
      else if (row.kind === 'dot') {
        ctx.fillStyle = row.colour;
        ctx.beginPath(); ctx.arc(gx + 24, ry, 13, 0, Math.PI * 2); ctx.fill();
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
  text(ctx, 'Legend: long flash = red ring · short = white · bell = green.', x + w / 2, y + h - 52, 17, '#4a3a22', 'center', 700);
  text(ctx, 'Count the flashes in each group: that is the notch.', x + w / 2, y + h - 24, 17, '#4a3a22', 'center');
}

function drawDial(ctx, state) {
  if (state.overlay === 'drawer') {
    panelTitle(ctx, 'LOCK 1 · ROTARY DIAL', 'Turn each wheel. Night, tide, hour — in that order.');
    state.locks.drawer.digits.forEach((d, i) => {
      const cx = 490 + i * 150;
      const grad = ctx.createLinearGradient(0, 272, 0, 396);
      grad.addColorStop(0, '#4a3520'); grad.addColorStop(0.5, '#2a1d12'); grad.addColorStop(1, '#4a3520');
      fillRR(ctx, cx - 56, 272, 112, 124, 14, grad, PALETTE.brass, 3);
      text(ctx, String((d + 9) % 10), cx, 296, 30, 'rgba(247,236,210,0.4)', 'center', 700, 'Verdana, sans-serif');
      text(ctx, String(d), cx, 340, 72, '#ffd982', 'center', 700, 'Verdana, sans-serif');
      text(ctx, String((d + 1) % 10), cx, 384, 30, 'rgba(247,236,210,0.4)', 'center', 700, 'Verdana, sans-serif');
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
    text(ctx, `attempts ${state.locks.drawer.attempts} · wrong tries cost nothing`, 640, 572, 15.5, '#a8936a', 'center');
  }
  if (state.overlay === 'hornBox') {
    panelTitle(ctx, 'LOCK 2 · FOG-HORN KEYPAD', 'Old Bell keeps count: long, then short, then bells.');
    drawKeypad(ctx, 520, 206, 240, 344, state.locks.hornBox.entry, 1);
    text(ctx, `attempts ${state.locks.hornBox.attempts} · C clears · ↵ submits`, 640, 572, 15.5, '#a8936a', 'center');
  }
  if (state.overlay === 'rings') {
    panelTitle(ctx, 'LOCK 3 · HATCH RINGS', 'Click a ring to turn its marker to the next notch.');
    drawRings(ctx, 522, 356, 150, state.locks.rings.notches, -1, true);
    RING_NAMES.forEach((name, i) => {
      const ry = 262 + i * 62;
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
    text(ctx, 'Decode the signal card, set the rings, pull.', 640, 572, 16, '#a8936a', 'center');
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
  fillRR(ctx, 330, 150, 620, 400, 18, 'rgba(20,26,34,0.94)', PALETTE.brass, 3);
  text(ctx, 'THE SIGNAL GOES OUT', 640, 216, 38, '#ffd982', 'center', 700);
  bodyLines(ctx, [
    'The hatch swings wide. Above the office,',
    'the Halden Light turns once, twice —',
    'and somewhere in the storm, a ship',
    'answers with three long blasts.',
    'You are out. Keeper Ansel would approve.',
  ], 262, 20.5, '#e8d9ae');
  const secs = Math.floor(state.elapsedMs / 1000);
  const attempts = state.locks.drawer.attempts + state.locks.hornBox.attempts + state.locks.rings.attempts;
  text(ctx, `time ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')} · lock attempts ${attempts} · hints ${state.hintsShown}`,
    640, 436, 17, '#cbb98a', 'center', 700, 'Verdana, sans-serif');
  for (const b of overlayButtons(state)) {
    fillRR(ctx, b.x, b.y, b.w, b.h, 12, PALETTE.green, '#ffd982', 2.5);
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 21, '#ffffff', 'center', 700, 'Verdana, sans-serif');
  }
}
