// render.js — draws the room in layers: wall, props, lamp light, hotspot highlights,
// banner, message, inventory bar, then any overlay panel. One frame, 1280x720.

import { PALETTE, rr, fillRR, seeded, woodGrain, paperSheet, plaque, text } from './paint.js';
import { HOTSPOTS, boundsOf } from './hotspots.js';
import { ITEMS } from '../items/inventory.js';
import { drawOverlay } from '../ui/overlays.js';
import { lightLevel, clueVisibility, OIL_LOW } from '../systems/oilLamp.js';
import { stormPhase, tideWord } from '../systems/tideStorm.js';
import { objectiveShort } from '../systems/objectives.js';
import { hornSchedule, hornSounding } from '../systems/fogHorn.js';
import { catMood } from '../systems/cat.js';
import { MIRROR_CENTRE, SENSOR_PLATE, beamOnPlate, beamTarget } from '../puzzles/mirror.js';
import { VALVE_BAND, VALVE_GAUGE, VALVE_LEVER } from '../puzzles/valve.js';
import { LENS_COLOURS, LENS_TRAY, LENS_HOME_Y, LENS_SLOT_Y, LENS_SLOT_X, LENS_RADIUS } from '../puzzles/lensTray.js';
import { BREAKER_PATTERN, BREAKER_PANEL, BREAKER_X, BREAKER_Y } from '../puzzles/breakers.js';
import { ringsCorrect } from '../puzzles/locks.js';

const RING_COLOURS = [PALETTE.red, PALETTE.white, PALETTE.green];

export function flicker(frame) {
  return 0.93 + 0.045 * Math.sin(frame * 0.11) + 0.025 * Math.sin(frame * 0.043 + 1.7);
}

export function render(ctx, state) {
  const shake = state.elapsedMs < state.shakeUntil ? Math.round(Math.sin(state.elapsedMs * 0.09) * 4) : 0;
  ctx.save();
  ctx.translate(shake, 0);
  drawWallAndFloor(ctx);
  drawContactShadows(ctx);
  drawWindow(ctx, state);
  drawWallProps(ctx, state);
  drawHatchAndChain(ctx, state);
  drawDesk(ctx, state);
  drawHornBox(ctx, state);
  drawDoor(ctx, state);
  drawPedestal(ctx, state);
  drawLensTray(ctx, state);
  drawCat(ctx, state);
  drawLamp(ctx, state);
  drawMirrorBeam(ctx, state);
  drawHornPulses(ctx, state);
  drawLightMask(ctx, state);
  drawHighlights(ctx, state);
  ctx.restore();
  drawBanner(ctx, state);
  drawInventoryBar(ctx, state);
  drawOverlay(ctx, state);
  drawMessage(ctx, state);
}

function drawWallAndFloor(ctx) {
  const wall = ctx.createLinearGradient(0, 56, 0, 470);
  wall.addColorStop(0, '#25665a');
  wall.addColorStop(0.75, '#1a4f44');
  wall.addColorStop(1, '#102f29');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 56, 1280, 414);
  // vertical wall boards
  for (let x = 0; x < 1280; x += 64) {
    ctx.fillStyle = `rgba(0,0,0,${0.08 + seeded(x) * 0.08})`;
    ctx.fillRect(x, 56, 3, 414);
    ctx.fillStyle = 'rgba(255,230,180,0.05)';
    ctx.fillRect(x + 3, 56, 2, 414);
  }
  // wainscot + skirting
  woodGrain(ctx, 0, 402, 1280, 68, '#5d3a1e', 41, 3);
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(0, 396, 1280, 8);
  // floor boards in shallow perspective
  const floor = ctx.createLinearGradient(0, 470, 0, 648);
  floor.addColorStop(0, '#6e4525');
  floor.addColorStop(1, '#4a2c15');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 470, 1280, 178);
  for (let i = 0; i < 5; i++) {
    const y = 492 + i * 34;
    ctx.fillStyle = 'rgba(15,8,3,0.5)';
    ctx.fillRect(0, y, 1280, 3);
  }
  for (let i = 0; i < 14; i++) {
    const x = i * 96 + seeded(i * 7) * 40;
    ctx.strokeStyle = 'rgba(20,10,4,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, 470); ctx.lineTo(x - 26, 648); ctx.stroke();
  }
  // rug under the pedestal
  ctx.save();
  ctx.translate(640, 622);
  ctx.scale(1, 0.24);
  const rug = ctx.createRadialGradient(0, 0, 30, 0, 0, 300);
  rug.addColorStop(0, '#a83a30');
  rug.addColorStop(0.8, '#6e2b28');
  rug.addColorStop(1, '#53201f');
  ctx.fillStyle = rug;
  ctx.beginPath(); ctx.arc(0, 0, 300, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c9973f'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(0, 0, 272, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(227,182,92,0.5)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 228, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 150, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(247,236,210,0.55)';
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const dx = Math.cos(a) * 250, dy = Math.sin(a) * 250;
    ctx.save(); ctx.translate(dx, dy); ctx.rotate(a + Math.PI / 4);
    ctx.fillRect(-7, -7, 14, 14); ctx.restore();
  }
  ctx.restore();
  // ceiling beam
  woodGrain(ctx, 0, 56, 1280, 26, '#4c2f16', 97, 2);
}

// Soft contact shadows so desk, horn cabinet, pedestal and crate sit on
// the floor instead of floating in a flat front-on view.
function drawContactShadows(ctx) {
  for (const [cx, cy, rx, ry] of [
    [210, 642, 205, 17],   // desk
    [1036, 644, 118, 15],  // horn cabinet
    [640, 645, 135, 16],   // pedestal
    [864, 644, 64, 12],    // crate
  ]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const shadow = ctx.createRadialGradient(0, 0, rx * 0.35, 0, 0, rx);
    shadow.addColorStop(0, 'rgba(8,4,2,0.52)');
    shadow.addColorStop(0.75, 'rgba(8,4,2,0.30)');
    shadow.addColorStop(1, 'rgba(8,4,2,0)');
    ctx.fillStyle = shadow;
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawWindow(ctx, state) {
  const x = 386, y = 88, w = 154, h = 252;
  fillRR(ctx, x - 10, y - 10, w + 20, h + 20, 70, '#4c2f16', '#2c1a0a', 3);
  ctx.save();
  rr(ctx, x, y, w, h, 62);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#2a4560');
  sky.addColorStop(0.55, '#3d6482');
  sky.addColorStop(1, '#22465a');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // moon behind cloud, with a halo
  const halo = ctx.createRadialGradient(x + 112, y + 52, 8, x + 112, y + 52, 62);
  halo.addColorStop(0, 'rgba(246,242,214,0.8)');
  halo.addColorStop(1, 'rgba(246,242,214,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x + 40, y - 10, 144, 130);
  ctx.fillStyle = 'rgba(248,246,224,0.97)';
  ctx.beginPath(); ctx.arc(x + 112, y + 52, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(42,69,96,0.72)';
  ctx.beginPath(); ctx.ellipse(x + 94, y + 60, 46, 15, 0, 0, Math.PI * 2); ctx.fill();
  // sea + moonlight path + whitecaps
  ctx.fillStyle = '#1d4252';
  ctx.fillRect(x, y + 168, w, h - 168);
  ctx.fillStyle = 'rgba(240,238,200,0.20)';
  ctx.beginPath();
  ctx.moveTo(x + 96, y + 168); ctx.lineTo(x + 128, y + 168);
  ctx.lineTo(x + 142, y + h); ctx.lineTo(x + 82, y + h);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(220,240,240,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    const wy = y + 178 + i * 9;
    const off = (state.frame * (0.4 + i * 0.05) + i * 37) % 60;
    ctx.beginPath();
    for (let wx = x - 60 + off; wx < x + w; wx += 60) {
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + 15, wy - 5, wx + 30, wy);
    }
    ctx.stroke();
  }
  // rocks
  ctx.fillStyle = '#0e1c24';
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x + 34, y + 196); ctx.lineTo(x + 70, y + h); ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x + w, y + h); ctx.lineTo(x + w - 40, y + 206); ctx.lineTo(x + w - 78, y + h); ctx.closePath(); ctx.fill();
  // rain streaks on the glass, seeded so they crawl deterministically
  ctx.strokeStyle = 'rgba(210,234,248,0.72)';
  ctx.lineWidth = 2.1;
  for (let i = 0; i < 42; i++) {
    const rx = x + seeded(i * 3 + 5) * w;
    const speed = 1.1 + seeded(i + 40) * 1.6;
    const ry = y + ((seeded(i + 80) * h + state.frame * speed) % h);
    const slant = 4 + state.gustStrength * 16;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - slant, ry + 15); ctx.stroke();
  }
  drawCondensation(ctx, state, x, y, w, h);
  ctx.restore();
  // glazing bars
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 4); ctx.lineTo(x + w / 2, y + h - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, y + 126); ctx.lineTo(x + w - 4, y + 126); ctx.stroke();
}

function drawWallProps(ctx, state) {
  drawTideChart(ctx, 58, 92, 180, 208, false, clueVisibility(state.oil), state.codes);
  plaque(ctx, 148, 308, 'TIDE CHART', 16);
  // barometer
  const bx = 300, by = 140;
  ctx.fillStyle = '#5d3a1e';
  ctx.beginPath(); ctx.arc(bx, by, 40, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath(); ctx.arc(bx, by, 33, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(bx, by, 33, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = i % 5 === 0 ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(bx + Math.cos(a) * 26, by + Math.sin(a) * 26);
    ctx.lineTo(bx + Math.cos(a) * 31, by + Math.sin(a) * 31);
    ctx.stroke();
  }
  const needle = Math.PI * 0.75 + (0.22 - stormPhase(state, state.gustStrength) * 0.18) * Math.PI * 1.5 + Math.sin(state.frame * 0.05) * 0.012 * (1 + state.gustStrength * 4);
  ctx.strokeStyle = PALETTE.red; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + Math.cos(needle) * 27, by + Math.sin(needle) * 27); ctx.stroke();
  // 10px at by+13 keeps the word clear of the r=33 rim (measured on the
  // full-resolution cover; at by+17 the corner clearance was under 4px).
  text(ctx, 'STORM', bx, by + 13, 10, PALETTE.ink, 'center', 700);
  // framed sketch of the lighthouse, under the wall clock
  fillRR(ctx, 812, 216, 98, 80, 4, '#4c2f16', '#2c1a0a', 3);
  paperSheet(ctx, 820, 223, 82, 66);
  [PALETTE.red, PALETTE.white, PALETTE.green].forEach((colour, i) => {
    const top = 240 + i * 14;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(853 - i * 2, top); ctx.lineTo(869 + i * 2, top);
    ctx.lineTo(871 + i * 2, top + 14); ctx.lineTo(851 - i * 2, top + 14);
    ctx.closePath(); ctx.fill();
  });
  ctx.strokeStyle = '#3c4a55'; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(848, 282); ctx.lineTo(853, 240); ctx.lineTo(869, 240); ctx.lineTo(874, 282); ctx.stroke();
  fillRR(ctx, 853, 230, 16, 10, 2, '#3c4a55');
  ctx.beginPath(); ctx.moveTo(851, 230); ctx.lineTo(861, 222); ctx.lineTo(871, 230); ctx.closePath();
  ctx.fillStyle = '#3c4a55'; ctx.fill();
  drawBreakers(ctx, state);
  // wall clock, stopped near midnight, second hand crawling
  const cx = 854, cy = 152;
  ctx.fillStyle = '#4c2f16';
  ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath(); ctx.arc(cx, cy, 39, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, 39, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = i % 3 === 0 ? 3 : 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 31, cy + Math.sin(a) * 31);
    ctx.lineTo(cx + Math.cos(a) * 36, cy + Math.sin(a) * 36);
    ctx.stroke();
  }
  const mins = 47 + state.elapsedMs / 60000;
  const hourA = ((11 + mins / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  const minA = (mins / 60) * Math.PI * 2 - Math.PI / 2;
  const secA = ((state.elapsedMs / 1000) % 60) / 60 * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = PALETTE.ink; ctx.lineCap = 'round';
  ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(hourA) * 20, cy + Math.sin(hourA) * 20); ctx.stroke();
  ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(minA) * 30, cy + Math.sin(minA) * 30); ctx.stroke();
  ctx.strokeStyle = PALETTE.red; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(secA) * 33, cy + Math.sin(secA) * 33); ctx.stroke();
  ctx.lineCap = 'butt';
  drawMirror(ctx, state);
  // schedule card taped beside the horn box
  drawScheduleCard(ctx, 820, 300, 104, 140, false, state.codes);
}

export function drawTideChart(ctx, x, y, w, h, closeUp, tickVisibility = 1, codes) {
  paperSheet(ctx, x, y, w, h, closeUp ? 0 : -0.012);
  const pad = w * 0.09;
  // Room-size heading sits 6px left of centre so its final S clears the pin.
  text(ctx, 'HALDEN TIDES', x + w / 2 - (closeUp ? 0 : 6), y + h * 0.09, closeUp ? 30 : 19, PALETTE.ink, 'center', 700);
  text(ctx, 'night · tide · hour', x + w / 2, y + h * 0.165, closeUp ? 19 : 14, '#54401f', 'center', 400);
  // Rows are dealt by the night seed; the ticked row states the dial code.
  const rows = codes.tideRows.map(([tide, hour], i) => [`Night ${i + 1}`, `Tide ${tide}`, `Hour ${hour}`]);
  const ticked = codes.drawer[0] - 1;
  const rowH = (h * 0.66) / rows.length;
  rows.forEach((row, i) => {
    const ry = y + h * 0.24 + i * rowH;
    if (i === ticked) {
      ctx.fillStyle = closeUp ? 'rgba(201,151,63,0.30)' : 'rgba(201,151,63,0.34)';
      ctx.fillRect(x + pad * 0.5, ry - rowH * 0.42, w - pad, rowH * 0.86);
    }
    ctx.strokeStyle = 'rgba(107,82,48,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x + pad, ry + rowH * 0.44); ctx.lineTo(x + w - pad, ry + rowH * 0.44); ctx.stroke();
    row.forEach((cell, j) => {
      text(ctx, cell, x + pad + (j * (w - pad * 2)) / 3 + 2, ry, closeUp ? 21 : 14.5,
        i === ticked ? '#6e3f08' : '#33240f', 'left', i === ticked ? 700 : 400);
    });
    if (i === ticked) {
      // the faint pencil tick, low-contrast in the room, plain in close-up
      ctx.strokeStyle = closeUp ? '#8a6420' : `rgba(110,64,10,${0.8 + 0.2 * tickVisibility})`;
      ctx.lineWidth = closeUp ? 4.5 : 4.6;
      ctx.lineCap = 'round';
      const tx = closeUp ? x + w - pad - 17 : x + w - 15;
      ctx.beginPath();
      ctx.moveTo(tx, ry + 2); ctx.lineTo(tx + (closeUp ? 11 : 7), ry + (closeUp ? 11 : 9));
      ctx.lineTo(tx + (closeUp ? 26 : 18), ry - (closeUp ? 13 : 12));
      ctx.stroke();
      ctx.lineCap = 'butt';
    }
  });
  // breaker pattern at the chart's foot: filled dot = switch up, hollow = down
  const dotsY = y + h * 0.918;
  text(ctx, 'breakers', x + pad, dotsY, closeUp ? 16 : 11.5, '#54401f', 'left', 700);
  BREAKER_PATTERN.forEach((up, i) => {
    const cx = x + w * 0.52 + i * (closeUp ? 34 : 21);
    ctx.beginPath(); ctx.arc(cx, dotsY, closeUp ? 9 : 6, 0, Math.PI * 2);
    if (up) { ctx.fillStyle = '#33240f'; ctx.fill(); }
    ctx.strokeStyle = '#33240f'; ctx.lineWidth = closeUp ? 2.6 : 1.8; ctx.stroke();
    if (closeUp) text(ctx, String(i + 1), cx, dotsY + 22, 13, '#54401f', 'center', 700, 'Verdana, sans-serif');
  });
  // pin
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath(); ctx.arc(x + w - (closeUp ? 22 : 14), y + (closeUp ? 20 : 14), closeUp ? 7 : 5, 0, Math.PI * 2); ctx.fill();
}

export function drawScheduleCard(ctx, x, y, w, h, closeUp, codes) {
  paperSheet(ctx, x, y, w, h, closeUp ? 0 : 0.02);
  // tape
  ctx.fillStyle = 'rgba(226,207,159,0.75)';
  ctx.fillRect(x + w / 2 - 22, y - 7, 44, 15);
  // In the room the cabinet already carries the OLD BELL name, so the note
  // drops its duplicate title and gives the three count lines the room.
  if (closeUp) {
    text(ctx, 'OLD BELL', x + w / 2, y + h * 0.14, 34, PALETTE.ink, 'center', 700);
    text(ctx, 'fog signal', x + w / 2, y + h * 0.26, 23, '#6b5230', 'center');
  }
  const [long, short, bells] = codes.horn;
  const lines = closeUp
    ? [`${long} long blasts`, `${short} short blasts`, `${bells} bells`]
    : [`${long} long`, `${short} short`, `${bells} bells`];
  lines.forEach((line, i) => {
    text(ctx, line, x + w / 2, y + h * (closeUp ? 0.44 + i * 0.19 : 0.30 + i * 0.24), closeUp ? 30 : 20, '#4a3a22', 'center', 700);
  });
}

function drawHatchAndChain(ctx, state) {
  const open = state.locks.rings.open;
  // ceiling hatch above the pedestal: brass frame, dark mouth, warm light seam
  const frame = ctx.createLinearGradient(628, 0, 862, 0);
  frame.addColorStop(0, '#8a6420'); frame.addColorStop(0.5, '#e3b65c'); frame.addColorStop(1, '#8a6420');
  fillRR(ctx, 628, 74, 234, 44, 6, frame, '#5e4212', 3);
  fillRR(ctx, 640, 84, 210, 26, 3, '#160d05', '#2c1a0a', 2.5);
  for (const rx of [640, 745, 850]) {
    ctx.fillStyle = '#5e4212';
    ctx.beginPath(); ctx.arc(rx, 79, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(rx, 113, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(656, 86, 18, 9);
  ctx.fillRect(816, 86, 18, 9);
  ctx.save();
  ctx.translate(640, 97);
  ctx.rotate(open ? -0.85 : 0);
  woodGrain(ctx, 0, -13, 210, 26, '#6e4525', 55, 2);
  ctx.strokeStyle = '#2c1a0a'; ctx.lineWidth = 3;
  ctx.strokeRect(0, -13, 210, 26);
  ctx.restore();
  if (!open) {
    // lamplight leaking along the hatch seam: the way out is up there
    const seam = ctx.createLinearGradient(640, 0, 850, 0);
    seam.addColorStop(0, 'rgba(255,214,140,0)');
    seam.addColorStop(0.5, 'rgba(255,224,160,0.95)');
    seam.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = seam;
    ctx.fillRect(644, 108, 202, 3.5);
  }
  if (open) {
    const beam = ctx.createLinearGradient(745, 82, 745, 430);
    beam.addColorStop(0, 'rgba(255,240,190,0.85)');
    beam.addColorStop(1, 'rgba(255,240,190,0.05)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(690, 84); ctx.lineTo(800, 84); ctx.lineTo(880, 440); ctx.lineTo(610, 440);
    ctx.closePath(); ctx.fill();
  }
  // pull chain down to the pedestal
  ctx.strokeStyle = '#9aa3ab';
  ctx.lineWidth = 3;
  const sway = Math.sin(state.frame * 0.09) * state.gustStrength * 9;
  for (let y = 112; y < 424; y += 13) {
    const cx = 770 + sway * ((y - 112) / 312);
    ctx.beginPath();
    ctx.ellipse(cx, y, 4.5, 7, (y / 13) % 2 ? 0.5 : -0.5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // handle
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(770 + sway, 440, 15, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#9aa3ab'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(762 + sway, 452); ctx.quadraticCurveTo(736, 462, 722, 478); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(728, 470, 6, 9, 0.7, 0, Math.PI * 2); ctx.stroke();
  // Right of the mirror beam's path, beside the chain it names.
  plaque(ctx, 736, 326, 'PULL', 14);
}

function drawDesk(ctx, state) {
  // body + top
  woodGrain(ctx, 36, 404, 348, 236, '#6b4122', 21, 5);
  ctx.strokeStyle = '#38220e'; ctx.lineWidth = 3;
  ctx.strokeRect(36, 404, 348, 236);
  woodGrain(ctx, 24, 386, 372, 26, '#85562c', 23, 2);
  ctx.strokeRect(24, 386, 372, 26);
  // side cupboard door
  fillRR(ctx, 330, 462, 42, 128, 4, '#5d3a1e', '#38220e', 2.5);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(340, 526, 5, 0, Math.PI * 2); ctx.fill();
  // mug of something long cold, left of the logbook
  fillRR(ctx, 44, 358, 32, 28, 5, '#2e5a5c', '#16302f', 2.5);
  ctx.strokeStyle = '#2e5a5c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(80, 372, 9, -Math.PI / 2, Math.PI / 2); ctx.stroke();
  ctx.fillStyle = '#3a2410';
  ctx.beginPath(); ctx.ellipse(60, 360, 14, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(247,236,210,0.5)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(54, 350); ctx.quadraticCurveTo(48, 340, 55, 332); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(66, 350); ctx.quadraticCurveTo(61, 341, 67, 334); ctx.stroke();
  // open logbook on the desk, pages ruled and written
  ctx.save();
  ctx.translate(185, 372);
  ctx.shadowColor = 'rgba(0,0,0,0.4)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
  fillRR(ctx, -92, -30, 184, 58, 6, '#7a2e28', '#4c1a16', 2.5);
  ctx.shadowColor = 'transparent';
  fillRR(ctx, -86, -26, 82, 50, 4, PALETTE.paper);
  fillRR(ctx, 4, -26, 82, 50, 4, PALETTE.paper);
  text(ctx, 'LOG', -45, -17, 12.5, '#7a2e28', 'center', 700);
  text(ctx, 'Night 4', 45, -17, 12, '#7a2e28', 'center', 700);
  ctx.strokeStyle = 'rgba(74,58,34,0.7)'; ctx.lineWidth = 1.7;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(-76, -6 + i * 11); ctx.lineTo(-14 - seeded(i) * 18, -6 + i * 11); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, -6 + i * 11); ctx.lineTo(76 - seeded(i + 9) * 22, -6 + i * 11); ctx.stroke();
  }
  ctx.restore();
  // Beside/above the logbook (x 93-277, y 342-400): the plaque's box
  // (x 245-355, y 312-340) clears the book, the sketch and the papers.
  plaque(ctx, 300, 312, 'LOGBOOK', 14);
  // stacked papers + ink pot + quill, right of the logbook
  ctx.save();
  ctx.translate(338, 378);
  ctx.rotate(-0.05); paperSheet(ctx, -38, -10, 76, 20);
  ctx.rotate(0.09); paperSheet(ctx, -36, -13, 72, 20);
  ctx.restore();
  ctx.strokeStyle = 'rgba(74,58,34,0.6)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 2; i++) {
    ctx.beginPath(); ctx.moveTo(312, 372 + i * 7); ctx.lineTo(352 - i * 12, 372 + i * 7); ctx.stroke();
  }
  fillRR(ctx, 356, 356, 25, 24, 4, '#22303c', '#10181f', 2);
  ctx.strokeStyle = '#e8e2d0'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(368, 358); ctx.quadraticCurveTo(378, 346, 386, 344); ctx.stroke();
  // drawer front; slides out when Lock 1 opens
  const swing = state.swing.drawer || 0;
  const dx = 64 + swing * 26;
  const dy = 462 + swing * 10;
  if (state.locks.drawer.open) {
    fillRR(ctx, 64, 462, 252, 128, 5, '#2c1a0a');
    // contents glow: key + note silhouettes until taken
    if (!state.opened.drawer) {
      drawItemIcon(ctx, 'cabinetKey', 118, 516, 1.5);
      drawItemIcon(ctx, 'tornNote', 192, 516, 1.4);
      drawItemIcon(ctx, 'matches', 262, 516, 1.4);
    }
  }
  fillRR(ctx, dx, dy, 252, 128, 5, '#7a4b26', '#38220e', 3);
  fillRR(ctx, dx + 14, dy + 14, 224, 100, 4, null, 'rgba(56,34,14,0.8)', 3);
  woodGrain(ctx, dx + 16, dy + 16, 220, 96, 'rgba(0,0,0,0)', 31, 3);
  // handle + padlock with three digit wheels
  ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(dx + 126, dy + 34, 20, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  drawPadlock(ctx, dx + 126, dy + 78, state.locks.drawer);
  plaque(ctx, 190, 420, state.locks.drawer.open ? 'LOCK 1 · OPEN' : 'LOCK 1 · DRAWER DIAL', 16);
}

export function drawPadlock(ctx, cx, cy, lock, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#7d868e'; ctx.lineWidth = 9;
  ctx.beginPath();
  if (lock.open) ctx.arc(-14, -34, 24, Math.PI * 0.95, Math.PI * 2.15);
  else ctx.arc(0, -30, 24, Math.PI, Math.PI * 2);
  ctx.stroke();
  const grad = ctx.createLinearGradient(0, -32, 0, 38);
  grad.addColorStop(0, '#e3b65c'); grad.addColorStop(1, '#9a7226');
  fillRR(ctx, -42, -32, 84, 70, 10, grad, '#5e4212', 3);
  lock.digits.forEach((d, i) => {
    const wx = -26 + i * 26;
    fillRR(ctx, wx - 11, -14, 22, 34, 4, '#2a1d12', '#5e4212', 2);
    text(ctx, String(d), wx, 4, 24, '#f7ecd2', 'center', 700, 'Verdana, sans-serif');
  });
  ctx.restore();
}

function drawHornBox(ctx, state) {
  const lock = state.locks.hornBox;
  // fog-horn cone on top
  const cone = ctx.createLinearGradient(936, 0, 1136, 0);
  cone.addColorStop(0, '#8a6420'); cone.addColorStop(0.5, '#e3b65c'); cone.addColorStop(1, '#8a6420');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(1006, 300); ctx.lineTo(946, 168); ctx.quadraticCurveTo(1036, 138, 1126, 168);
  ctx.lineTo(1066, 300); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#6e4f16';
  ctx.beginPath(); ctx.ellipse(1036, 166, 90, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3a2a0c';
  ctx.beginPath(); ctx.ellipse(1036, 166, 74, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,233,168,0.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(1036, 166, 90, 17, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  // steel cabinet body
  const steel = ctx.createLinearGradient(936, 0, 1136, 0);
  steel.addColorStop(0, '#4d6a6e'); steel.addColorStop(0.5, '#62868a'); steel.addColorStop(1, '#3f5a5e');
  fillRR(ctx, 936, 300, 200, 340, 8, steel, '#22383b', 3.5);
  // rivets
  ctx.fillStyle = '#2c4448';
  for (const [rx, ry] of [[950, 316], [1122, 316], [950, 624], [1122, 624], [950, 470], [1122, 470]]) {
    ctx.beginPath(); ctx.arc(rx, ry, 5, 0, Math.PI * 2); ctx.fill();
  }
  if (lock.open) {
    // door swung aside: dark interior, signal card inside until taken
    fillRR(ctx, 952, 356, 168, 220, 6, '#3d5c62', '#22383b', 3);
    if (!state.opened.hornBox) drawItemIcon(ctx, 'signalCard', 1036, 452, 2.1);
    ctx.save();
    ctx.translate(952, 356);
    ctx.transform(0.32, 0.06, 0, 1, 0, 0);
    fillRR(ctx, -168, 0, 168, 220, 6, '#6f9aa0', '#22383b', 3);
    fillRR(ctx, -150, 18, 132, 184, 6, null, 'rgba(34,56,59,0.65)', 3);
    ctx.restore();
  } else if (!lock.coverOpen && state.shotName !== 'cover') {
    // The keypad itself stays visible behind its locked cover: buttons and
    // display read at a glance, the brass keyhole badge is subordinate.
    drawKeypad(ctx, 966, 368, 140, 176, lock.entry, 0.68);
    fillRR(ctx, 962, 364, 148, 184, 8, 'rgba(63,90,94,0.38)', '#22383b', 3);
    ctx.fillStyle = PALETTE.brass;
    ctx.strokeStyle = '#5e4212';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(1096, 392, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2a1d12';
    ctx.beginPath(); ctx.arc(1096, 388, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(1093, 388, 6, 12);
  } else {
    // Cover open in play — or the cover screenshot staging, which draws the
    // keypad uncovered (140px wide) so it reads at thumbnail size. Normal
    // play still needs the cabinet key before the plate comes off.
    drawKeypad(ctx, 966, 368, 140, 176, lock.entry, 0.68);
  }
  // red valve wheel on the cabinet front
  ctx.strokeStyle = PALETTE.red; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(972, 340, 17, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI;
    ctx.beginPath();
    ctx.moveTo(972 - Math.cos(a) * 16, 340 - Math.sin(a) * 16);
    ctx.lineTo(972 + Math.cos(a) * 16, 340 + Math.sin(a) * 16);
    ctx.stroke();
  }
  text(ctx, 'OLD BELL', 1064, 334, 21, '#eef3ec', 'center', 700);
  plaque(ctx, 1036, 566, lock.open ? 'LOCK 2 · OPEN' : 'LOCK 2 · KEYPAD', 18);
  // crate + oil can beside the cabinet
  woodGrain(ctx, 812, 556, 104, 84, '#6b4122', 63, 3);
  ctx.strokeStyle = '#38220e'; ctx.lineWidth = 3;
  ctx.strokeRect(812, 556, 104, 84);
  ctx.beginPath(); ctx.moveTo(812, 556); ctx.lineTo(916, 640); ctx.moveTo(916, 556); ctx.lineTo(812, 640); ctx.stroke();
  if (!state.opened.oilCan) {
    drawItemIcon(ctx, 'oilCan', 864, 520, 1.9);
    plaque(ctx, 864, 458, 'OIL', 13);
  }
  drawValve(ctx, state);
}

// Pressure valve bolted to the crate front: round gauge, green band, lever.
function drawValve(ctx, state) {
  fillRR(ctx, 820, 564, 88, 72, 6, '#3d4a4c', '#22383b', 2.4);
  const { x, y, r } = VALVE_GAUGE;
  ctx.fillStyle = PALETTE.paper;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  const angleFor = (v) => Math.PI * 0.75 + (v / 100) * Math.PI * 1.5;
  ctx.strokeStyle = PALETTE.green; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(x, y, r - 5, angleFor(VALVE_BAND[0]), angleFor(VALVE_BAND[1])); ctx.stroke();
  const needle = angleFor(state.valve.needle);
  ctx.strokeStyle = PALETTE.red; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(needle) * (r - 4), y + Math.sin(needle) * (r - 4)); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill();
  // lever: pulled toward the player while held
  const pull = state.valve.holding ? 14 : 0;
  ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(VALVE_LEVER.x, VALVE_LEVER.y + 16);
  ctx.lineTo(VALVE_LEVER.x + pull * 0.4, VALVE_LEVER.y - 18 + pull); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = PALETTE.red;
  ctx.beginPath(); ctx.arc(VALVE_LEVER.x + pull * 0.4, VALVE_LEVER.y - 20 + pull, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(VALVE_LEVER.x + pull * 0.4, VALVE_LEVER.y - 20 + pull, 7, 0, Math.PI * 2); ctx.stroke();
  text(ctx, state.valve.tuned ? 'VALVE · SET' : 'VALVE', 864, 574, 11.5, '#ffd982', 'center', 700, 'Verdana, sans-serif');
}

export function drawKeypad(ctx, x, y, w, h, entry, scale = 1) {
  fillRR(ctx, x, y, w, h, 8, '#22383b', '#101d1f', 3);
  const pad = 10 * scale + 4;
  fillRR(ctx, x + pad, y + pad, w - pad * 2, 34 * scale + 8, 5, '#cfe3c8', '#101d1f', 2);
  const shown = (entry + '___').slice(0, 3).split('').join(' ');
  text(ctx, shown, x + w / 2, y + pad + (34 * scale + 8) / 2 + 1, 26 * scale + 6, '#1d3320', 'center', 700, 'Verdana, sans-serif');
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'E'];
  const kw = (w - pad * 2 - 12) / 3;
  const kh = (h - pad * 2 - (34 * scale + 8) - 18) / 4;
  keys.forEach((key, i) => {
    const kx = x + pad + (i % 3) * (kw + 6);
    const ky = y + pad + 34 * scale + 14 + Math.floor(i / 3) * (kh + 5);
    const fill = key === 'E' ? '#2e8b57' : key === 'C' ? '#c8402e' : '#e8e2d0';
    fillRR(ctx, kx, ky, kw, kh, 5, fill, '#101d1f', 2);
    text(ctx, key === 'E' ? '↵' : key, kx + kw / 2, ky + kh / 2 + 1, 19 * scale + 5,
      key === 'E' || key === 'C' ? '#ffffff' : '#2a1d12', 'center', 700, 'Verdana, sans-serif');
  });
  return { keys, pad, kw, kh };
}

function drawDoor(ctx, state) {
  woodGrain(ctx, 1192, 110, 80, 530, '#5d3a1e', 71, 4, true);
  ctx.strokeStyle = '#2c1a0a'; ctx.lineWidth = 3;
  ctx.strokeRect(1192, 110, 80, 530);
  fillRR(ctx, 1204, 140, 56, 150, 4, null, 'rgba(28,16,6,0.75)', 3);
  fillRR(ctx, 1204, 330, 56, 150, 4, null, 'rgba(28,16,6,0.75)', 3);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(1208, 392, 8, 0, Math.PI * 2); ctx.fill();
  // storm water seeping under the door, growing with the tide gauge
  const seep = state.tide / 100;
  ctx.fillStyle = `rgba(90,140,160,${0.35 + seep * 0.4})`;
  ctx.beginPath(); ctx.ellipse(1228 - seep * 46, 642, 30 + seep * 74, 5 + seep * 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = `rgba(160,205,225,${0.25 + seep * 0.45})`;
  ctx.fillRect(1194, 636 - seep * 14, 78, 3 + seep * 5);
  // rusty key on its hook by the door (the red herring), until taken;
  // hung fully on the door so it never straddles the cabinet edge
  if (!state.opened.rustyKey) {
    ctx.strokeStyle = '#454e55'; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.moveTo(1226, 196); ctx.quadraticCurveTo(1226, 216, 1214, 218); ctx.stroke();
    ctx.fillStyle = '#454e55';
    ctx.beginPath(); ctx.arc(1226, 194, 5, 0, Math.PI * 2); ctx.fill();
    drawItemIcon(ctx, 'rustyKey', 1226, 242, 1.55);
  }
}

function drawPedestal(ctx, state) {
  // stone-and-brass pedestal, foreground centre
  const stone = ctx.createLinearGradient(500, 0, 780, 0);
  stone.addColorStop(0, '#5c6066'); stone.addColorStop(0.5, '#7c8187'); stone.addColorStop(1, '#4c5054');
  ctx.fillStyle = stone;
  ctx.beginPath();
  ctx.moveTo(548, 640); ctx.lineTo(572, 470); ctx.lineTo(708, 470); ctx.lineTo(732, 640);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#33373b'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(30,34,38,0.5)'; ctx.lineWidth = 2;
  for (const y of [516, 562, 606]) {
    ctx.beginPath(); ctx.moveTo(556 + (640 - y) * 0.12, y); ctx.lineTo(724 - (640 - y) * 0.12, y); ctx.stroke();
  }
  // brass collar + the three coloured rings, large enough to read as a thumbnail
  ctx.fillStyle = '#8a6420';
  ctx.beginPath(); ctx.ellipse(640, 472, 148, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9973f';
  ctx.beginPath(); ctx.ellipse(640, 464, 148, 26, 0, 0, Math.PI * 2); ctx.fill();
  // Cover staging dims the notch numerals so the rings stand out; normal
  // play keeps them at full contrast so positions stay readable.
  drawRings(ctx, 640, 512, 96, state.locks.rings.notches, -1,
    state.shotName === 'cover' ? 'dim' : true);
  // brass sensor plate on the pedestal front: the mirror beam must strike it
  const plateGlow = state.mirror.aligned || beamOnPlate(state);
  if (plateGlow) {
    const halo = ctx.createRadialGradient(SENSOR_PLATE.x, SENSOR_PLATE.y, 2, SENSOR_PLATE.x, SENSOR_PLATE.y, 46);
    halo.addColorStop(0, 'rgba(255,233,168,0.85)');
    halo.addColorStop(1, 'rgba(255,200,94,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(SENSOR_PLATE.x, SENSOR_PLATE.y, 46, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = plateGlow ? '#ffe9a8' : '#c9973f';
  ctx.beginPath(); ctx.ellipse(SENSOR_PLATE.x, SENSOR_PLATE.y, 36, 11, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(SENSOR_PLATE.x, SENSOR_PLATE.y, 36, 11, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#5e4212';
  ctx.beginPath(); ctx.arc(SENSOR_PLATE.x, SENSOR_PLATE.y, 4, 0, Math.PI * 2); ctx.fill();
  if (state.beacon.oiled && !state.beacon.lit) {
    // fresh oil glistens on the pedestal collar, waiting for a match
    ctx.fillStyle = 'rgba(255,214,120,0.55)';
    ctx.beginPath(); ctx.ellipse(640, 460, 86, 12, 0, 0, Math.PI * 2); ctx.fill();
    plaque(ctx, 640, 368, 'BEACON OILED · LIGHT IT', 15);
  } else if (state.beacon.lit) {
    const f = flicker(state.frame);
    const flame = ctx.createRadialGradient(640, 512, 4, 640, 512, 88 * f);
    flame.addColorStop(0, 'rgba(255,246,216,0.95)');
    flame.addColorStop(0.35, 'rgba(255,200,94,0.55)');
    flame.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = flame;
    ctx.beginPath(); ctx.arc(640, 512, 88 * f, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath(); ctx.ellipse(640, 506, 11 * f, 20 * f, 0, 0, Math.PI * 2); ctx.fill();
    // No second aligned/pull-chain label here: the mirror plaque and the
    // objective already say it, and the beam would cross this spot.
    // Parked left of the beam line when aligned so it never crosses the text.
    plaque(ctx, state.mirror.aligned ? 548 : 640, 368,
      state.locks.rings.open ? 'LOCK 3 · OPEN' : ringsCorrect(state) ? 'LOCK 3 · SOLVED' : 'BEACON LIT', 15);
  } else {
    plaque(ctx, 640, 368, state.locks.rings.open ? 'LOCK 3 · OPEN' : ringsCorrect(state) ? 'LOCK 3 · SOLVED' : 'LOCK 3 · HATCH RINGS', 16);
  }
}

// Three concentric rings (red, white, green); each marker sits on notch 1-4
// (top, right, bottom, left). Shared by the room and the close-up dial.
export function drawRings(ctx, cx, cy, radius, notches, activeRing, labelled) {
  // backing plate
  const plate = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, radius * 0.2, cx, cy, radius * 1.12);
  plate.addColorStop(0, '#4a3520');
  plate.addColorStop(1, '#2a1d12');
  ctx.fillStyle = plate;
  ctx.beginPath(); ctx.arc(cx, cy, radius * 1.1, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brassDark; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, radius * 1.1, 0, Math.PI * 2); ctx.stroke();
  // brass frame bolts + dark spokes behind the rings: a machine, not a target
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    ctx.fillStyle = '#e3b65c'; ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * radius * 1.04, cy + Math.sin(a) * radius * 1.04, radius * 0.045, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(16,10,5,0.85)';
  ctx.lineWidth = radius * 0.09; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * radius * 0.18, cy + Math.sin(a) * radius * 0.18);
    ctx.lineTo(cx + Math.cos(a) * radius * 1.02, cy + Math.sin(a) * radius * 1.02);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  const radii = [radius * 0.88, radius * 0.63, radius * 0.38];
  const width = radius * 0.2;
  radii.forEach((r, i) => {
    ctx.strokeStyle = RING_COLOURS[i];
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, r + width / 2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, r - width / 2, 0, Math.PI * 2); ctx.stroke();
    // four notch sockets
    for (let n = 1; n <= 4; n++) {
      const a = -Math.PI / 2 + (n - 1) * Math.PI / 2;
      const nx = cx + Math.cos(a) * r;
      const ny = cy + Math.sin(a) * r;
      ctx.fillStyle = 'rgba(20,12,6,0.55)';
      ctx.beginPath(); ctx.arc(nx, ny, width * 0.2, 0, Math.PI * 2); ctx.fill();
      if (labelled && i === 0) {
        const dim = labelled === 'dim';
        text(ctx, String(n), cx + Math.cos(a) * (r + width * 0.85), cy + Math.sin(a) * (r + width * 0.85),
          radius * (dim ? 0.14 : 0.17), dim ? 'rgba(247,236,210,0.42)' : '#f7ecd2',
          'center', 700, 'Verdana, sans-serif');
      }
    }
    // grip handle on each ring so it reads as a dial you turn, not a target
    const ha = -Math.PI / 2 + (notches[i] - 1) * Math.PI / 2 + Math.PI / 4;
    const hx2 = cx + Math.cos(ha) * r;
    const hy2 = cy + Math.sin(ha) * r;
    ctx.strokeStyle = '#33230a'; ctx.lineWidth = Math.max(3, width * 0.22); ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ha) * (r - width * 0.55), cy + Math.sin(ha) * (r - width * 0.55));
    ctx.lineTo(cx + Math.cos(ha) * (r + width * 0.55), cy + Math.sin(ha) * (r + width * 0.55));
    ctx.stroke(); ctx.lineCap = 'butt';
    ctx.fillStyle = '#e3b65c'; ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(hx2, hy2, width * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // brass marker on the chosen notch
    const a = -Math.PI / 2 + (notches[i] - 1) * Math.PI / 2;
    const mx = cx + Math.cos(a) * r;
    const my = cy + Math.sin(a) * r;
    ctx.fillStyle = i === activeRing ? '#ffe9a8' : PALETTE.brass;
    ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(mx, my, width * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#33230a';
    ctx.beginPath(); ctx.arc(mx, my, width * 0.16, 0, Math.PI * 2); ctx.fill();
  });
  // hub
  const hub = ctx.createRadialGradient(cx - 8, cy - 8, 4, cx, cy, radius * 0.24);
  hub.addColorStop(0, '#e3b65c'); hub.addColorStop(1, '#8a6420');
  ctx.fillStyle = hub;
  ctx.beginPath(); ctx.arc(cx, cy, radius * 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, radius * 0.22, 0, Math.PI * 2); ctx.stroke();
  // gear teeth + keyhole in the hub
  ctx.fillStyle = '#8a6420';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a);
    ctx.fillRect(radius * 0.19, -radius * 0.035, radius * 0.07, radius * 0.07);
    ctx.restore();
  }
  ctx.fillStyle = '#2a1d12';
  ctx.beginPath(); ctx.arc(cx, cy - radius * 0.04, radius * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - radius * 0.045, cy + radius * 0.1); ctx.lineTo(cx + radius * 0.045, cy + radius * 0.1);
  ctx.lineTo(cx + radius * 0.02, cy - radius * 0.02); ctx.lineTo(cx - radius * 0.02, cy - radius * 0.02);
  ctx.closePath(); ctx.fill();
}

// Brass mirror on the back wall beside the hatch, tilted by its step count.
function drawMirror(ctx, state) {
  const { x, y } = MIRROR_CENTRE;
  const tilt = (state.mirror.steps - 3) * 0.09;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = '#8a6420';
  ctx.beginPath(); ctx.ellipse(0, 0, 34, 46, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, 0, 34, 46, 0, 0, Math.PI * 2); ctx.stroke();
  const glass = ctx.createLinearGradient(-26, -38, 26, 38);
  glass.addColorStop(0, state.mirror.aligned ? '#fff3cf' : '#b9d2d8');
  glass.addColorStop(0.5, '#7fa3ad');
  glass.addColorStop(1, '#4c6a74');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, 0, 26, 38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,246,216,0.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-14, 26); ctx.lineTo(10, -30); ctx.stroke();
  ctx.restore();
  // pencilled note pinned under the frame
  ctx.save();
  ctx.translate(x, y + 58);
  ctx.rotate(-0.03);
  paperSheet(ctx, -30, -9, 60, 18);
  ctx.strokeStyle = 'rgba(74,58,34,0.8)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-22, -2); ctx.lineTo(20, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-22, 4); ctx.lineTo(12, 4); ctx.stroke();
  ctx.restore();
  // When aligned the reflected beam runs from the mirror to the sensor
  // plate through (675, 300); park the wider plaque left of that line so
  // the beam never crosses its text.
  plaque(ctx, state.mirror.aligned ? x - 112 : x, y + 72,
    state.mirror.aligned ? 'MIRROR · ALIGNED' : 'MIRROR', 13);
}

// The hanging lamp's beam: lamp -> mirror -> wherever the tilt throws it.
function drawMirrorBeam(ctx, state) {
  if (state.oil <= 0) return;
  const level = lightLevel(state.oil);
  const onPlate = beamOnPlate(state);
  const target = beamTarget(state);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(255,224,150,${0.12 + 0.16 * level})`;
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(612, 198); ctx.lineTo(MIRROR_CENTRE.x - 18, MIRROR_CENTRE.y); ctx.stroke();
  ctx.strokeStyle = onPlate
    ? `rgba(255,236,175,${0.55 + 0.35 * level})`
    : `rgba(255,224,150,${0.07 + 0.10 * level})`;
  ctx.lineWidth = onPlate ? 9 : 6;
  ctx.beginPath(); ctx.moveTo(MIRROR_CENTRE.x - 6, MIRROR_CENTRE.y + 8); ctx.lineTo(target.x, target.y); ctx.stroke();
  ctx.restore();
}

// Lens tray beside the ring pedestal: home row above, order slots below.
function drawLensTray(ctx, state) {
  const { x, y, w, h } = LENS_TRAY;
  woodGrain(ctx, x, y, w, h, '#5d3a1e', 83, 2);
  ctx.strokeStyle = '#38220e'; ctx.lineWidth = 2.6;
  ctx.strokeRect(x, y, w, h);
  const drawLens = (colour, cx, cy) => {
    ctx.fillStyle = LENS_COLOURS[colour];
    ctx.beginPath(); ctx.arc(cx, cy, LENS_RADIUS, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a6420'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, LENS_RADIUS, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(cx - 5, cy - 6, 5, 3.4, -0.6, 0, Math.PI * 2); ctx.fill();
  };
  LENS_SLOT_X.forEach((cx, i) => {
    ctx.strokeStyle = 'rgba(20,12,6,0.65)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, LENS_HOME_Y, LENS_RADIUS + 2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, LENS_SLOT_Y, LENS_RADIUS + 2, 0, Math.PI * 2); ctx.stroke();
    text(ctx, String(i + 1), cx, LENS_SLOT_Y + 24, 11, '#cbb98a', 'center', 700, 'Verdana, sans-serif');
    const drag = state.lenses.drag;
    if (state.lenses.home[i] && !(drag && drag.zone === 'home' && drag.index === i)) {
      drawLens(state.lenses.home[i], cx, LENS_HOME_Y);
    }
    if (state.lenses.placed[i] && !(drag && drag.zone === 'slot' && drag.index === i)) {
      drawLens(state.lenses.placed[i], cx, LENS_SLOT_Y);
    }
  });
  if (state.lenses.drag) drawLens(state.lenses.drag.colour, state.lenses.drag.x, state.lenses.drag.y);
  plaque(ctx, x + w / 2, y - 36, state.lenses.sorted ? 'LENSES · SET' : 'LENSES', 14);
}

// Four breaker toggles under the barometer, labelled Night 1-4.
function drawBreakers(ctx, state) {
  const { x, y, w, h } = BREAKER_PANEL;
  fillRR(ctx, x, y, w, h, 6, '#2c3a3c', '#16262a', 2.6);
  text(ctx, state.breakers.set ? 'BREAKERS · SET' : 'BREAKERS', x + w / 2, y + 16, 12,
    state.breakers.set ? '#ffd982' : '#cbb98a', 'center', 700, 'Verdana, sans-serif');
  BREAKER_X.forEach((cx, i) => {
    const up = state.breakers.toggles[i];
    fillRR(ctx, cx - 8, BREAKER_Y - 26, 16, 52, 5, '#16262a', 'rgba(201,151,63,0.65)', 1.6);
    const knobY = up ? BREAKER_Y - 15 : BREAKER_Y + 15;
    fillRR(ctx, cx - 6, knobY - 9, 12, 18, 4, up ? PALETTE.green : '#8a7a5c', '#2c1a0a', 1.6);
    text(ctx, `N${i + 1}`, cx, BREAKER_Y + 40, 11.5, '#cbb98a', 'center', 700, 'Verdana, sans-serif');
  });
}

function drawLamp(ctx, state) {
  const cx = 590;
  ctx.strokeStyle = '#2c1a0a'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(cx, 82); ctx.lineTo(cx, 112); ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(cx, 112, 6, 0, Math.PI * 2); ctx.fill();
  // wide enamel shade
  const shade = ctx.createLinearGradient(cx - 60, 0, cx + 60, 0);
  shade.addColorStop(0, '#1c3a3c'); shade.addColorStop(0.5, '#37706f'); shade.addColorStop(1, '#16302f');
  ctx.fillStyle = shade;
  ctx.beginPath();
  ctx.moveTo(cx - 22, 106); ctx.lineTo(cx + 22, 106); ctx.lineTo(cx + 76, 172); ctx.lineTo(cx - 76, 172);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#0f2222'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,224,160,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - 76, 172); ctx.lineTo(cx + 76, 172); ctx.stroke();
  // glass chimney + flame, larger so the light source reads at thumbnail size
  const f = flicker(state.frame) * (0.45 + lightLevel(state.oil) * 0.55) * (1 - state.gustStrength * 0.18);
  fillRR(ctx, cx - 25, 168, 50, 54, 15, 'rgba(255,214,140,0.30)', 'rgba(255,224,160,0.5)', 1.6);
  const flame = ctx.createRadialGradient(cx, 198, 2, cx, 198, 32 * f);
  flame.addColorStop(0, '#fff6d8');
  flame.addColorStop(0.45, '#ffc85e');
  flame.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = flame;
  ctx.beginPath(); ctx.ellipse(cx, 196, 17 * f, 29 * f, Math.sin(state.frame * 0.07) * 0.08, 0, Math.PI * 2); ctx.fill();
  fillRR(ctx, cx - 32, 218, 64, 17, 6, '#8a6420', '#5e4212', 2);
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(cx + 40, 226, 7, 0, Math.PI * 2); ctx.fill();
}

function drawLightMask(ctx, state) {
  const level = lightLevel(state.oil);
  const f = flicker(state.frame) * (0.55 + level * 0.45) * (1 - state.gustStrength * 0.12);
  // visible warm cone falling from the lamp shade toward the pedestal
  const cone = ctx.createLinearGradient(0, 166, 0, 486);
  cone.addColorStop(0, `rgba(255,206,110,${0.52 * f * level})`);
  cone.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(520, 174); ctx.lineTo(660, 174); ctx.lineTo(782, 486); ctx.lineTo(398, 486);
  ctx.closePath(); ctx.fill();
  // warm pool of lamplight; edges fall off but the playfield stays readable
  const glow = ctx.createRadialGradient(590, 190, 60, 590, 230, (430 + 330 * level) * f);
  glow.addColorStop(0, `rgba(255,196,96,${(state.breakers.set ? 0.58 : 0.44) * level})`);
  glow.addColorStop(0.45, `rgba(255,176,80,${0.10 * level})`);
  glow.addColorStop(1, `rgba(6,10,18,${0.66 + (1 - level) * 0.26})`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 56, 1280, 592);
  const vig = ctx.createRadialGradient(640, 350, 380, 640, 350, 900);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(3,6,12,0.80)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 56, 1280, 592);
}

function drawHighlights(ctx, state) {
  if (state.mode !== 'explore') return;
  const activeId = state.hoverId || (state.focusIndex >= 0 ? HOTSPOTS[state.focusIndex].id : null);
  if (!activeId) return;
  const spot = HOTSPOTS.find((h) => h.id === activeId);
  if (!spot) return;
  const b = boundsOf(spot);
  ctx.strokeStyle = 'rgba(255,220,130,0.95)';
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 6]);
  rr(ctx, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 10);
  ctx.stroke();
  ctx.setLineDash([]);
  // name tag beside the object, clamped inside the room
  ctx.font = "700 17px Georgia, serif";
  const w = ctx.measureText(spot.name).width + 24;
  const tx = Math.max(8, Math.min(1280 - w - 8, b.x + b.w / 2 - w / 2));
  const ty = b.y > 150 ? b.y - 42 : b.y + b.h + 10;
  fillRR(ctx, tx, ty, w, 32, 8, 'rgba(26,18,10,0.92)', PALETTE.brass, 2);
  text(ctx, spot.name, tx + w / 2, ty + 17, 17, '#f7ecd2', 'center', 700);
}

function drawBanner(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, 56);
  grad.addColorStop(0, '#24313d');
  grad.addColorStop(1, '#141d26');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1280, 56);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, 54, 1280, 2);
  // Fixed columns, no shared lines: title | objective (ellipsised to its
  // column) | OIL | TIDE | lock pips. The night seed lives in the journal
  // header only, never on the top bar.
  text(ctx, "THE KEEPER'S NIGHT", 22, 29, 24, '#f7ecd2', 'left', 700);
  // Shown in every mode, win included ("Objective: Signal out").
  ctx.font = "700 15.5px Verdana, sans-serif";
  let objective = `Objective: ${objectiveShort(state)}`;
  while (objective.length > 4 && ctx.measureText(objective).width > 322) {
    objective = objective.slice(0, -2).trimEnd() + '…';
  }
  text(ctx, objective, 362, 29, 15.5, '#ffd982', 'left', 700, 'Verdana, sans-serif');
  ctx.strokeStyle = 'rgba(201,151,63,0.45)'; ctx.lineWidth = 1.6;
  for (const dx of [344, 692, 1030]) { ctx.beginPath(); ctx.moveTo(dx, 9); ctx.lineTo(dx, 47); ctx.stroke(); }
  drawGauge(ctx, 702, 'OIL', state.oil,
    state.oil <= OIL_LOW ? '#e05a3a' : '#e3b65c', `${Math.round(state.oil)}%`);
  drawGauge(ctx, 862, 'TIDE', state.tide, '#5aa7c9',
    `${Math.round(state.tide)}% ${tideWord(state.tide)}`);
  // Lock 3's pip ticks the moment the rings are correctly set (and
  // unticks if they are turned away again), not only at the chain pull.
  const locks = [state.locks.drawer.open, state.locks.hornBox.open,
    state.locks.rings.open || ringsCorrect(state)];
  locks.forEach((open, i) => {
    const cx = 1084 + i * 52;
    ctx.fillStyle = open ? PALETTE.green : '#5a4632';
    ctx.beginPath(); ctx.arc(cx, 28, 15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, 28, 15, 0, Math.PI * 2); ctx.stroke();
    text(ctx, open ? '✓' : String(i + 1), cx, 29, 16, '#ffffff', 'center', 700, 'Verdana, sans-serif');
  });
}

// Expanding pulse rings from Old Bell's cone while the signal sounds.
function drawHornPulses(ctx, state) {
  if (!hornSounding(state)) return;
  const into = state.elapsedMs - state.hornLastMs;
  for (const blast of hornSchedule(state.codes)) {
    const age = into - blast.atMs;
    if (age < 0 || age > 1500) continue;
    const r = 30 + age * 0.16;
    ctx.strokeStyle = `rgba(255,224,160,${0.92 * (1 - age / 1500)})`;
    ctx.lineWidth = blast.kind === 'long' ? 9 : blast.kind === 'bell' ? 7 : 5;
    ctx.beginPath();
    ctx.ellipse(1036, 158, r, r * 0.42, 0, Math.PI * 1.08, Math.PI * 1.92);
    ctx.stroke();
  }
}

function drawGauge(ctx, x, label, value, colour, suffix) {
  text(ctx, label, x, 17, 14, '#cbb98a', 'left', 700, 'Verdana, sans-serif');
  text(ctx, suffix, x + 150, 17, 14, '#f7ecd2', 'right', 700, 'Verdana, sans-serif');
  fillRR(ctx, x, 30, 150, 13, 6, 'rgba(247,236,210,0.12)', 'rgba(201,151,63,0.7)', 1.4);
  const w = Math.max(0, Math.min(1, value / 100)) * 146;
  if (w > 2) fillRR(ctx, x + 2, 32, w, 9, 4, colour);
}

// In dial mode the message sits in its own bar below the panel. In explore
// mode it is drawn inside the inventory strip (see drawInventoryBar), never
// over the room scene, the desk or the cat.
function drawMessage(ctx, state) {
  if (!state.message || state.mode !== 'dial') return;
  ctx.font = "italic 600 19px Georgia, serif";
  const w = Math.min(600, ctx.measureText(state.message).width + 40);
  const x = 640 - w / 2;
  const y = 606;
  fillRR(ctx, x, y, w, 36, 10, 'rgba(20,14,8,0.92)', 'rgba(201,151,63,0.85)', 1.8);
  text(ctx, state.message, x + w / 2, y + 19, 18.5, '#f7ecd2', 'center', 600);
}

function wrapLines(ctx, str, maxWidth) {
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = trial;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export const SLOT = { x: 196, y: 664, size: 50, gap: 16 };
export const JOURNAL_BTN = { x: 730, y: 662, w: 118, h: 44 };
export const HINT_BTN = { x: 1176, y: 662, w: 80, h: 44 };

function drawInventoryBar(ctx, state) {
  const grad = ctx.createLinearGradient(0, 648, 0, 720);
  grad.addColorStop(0, '#2c1d10');
  grad.addColorStop(1, '#1a1108');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 648, 1280, 72);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, 648, 1280, 2);
  text(ctx, 'INVENTORY', 26, 688, 19, '#e3b65c', 'left', 700, 'Verdana, sans-serif');
  for (let i = 0; i < 8; i++) {
    const x = SLOT.x + i * (SLOT.size + SLOT.gap);
    const itemId = state.inventory[i];
    const selected = itemId && itemId === state.selectedItem;
    // slot number in the strip above the slot, outside the icon area
    text(ctx, String(i + 1), x + SLOT.size / 2, SLOT.y - 7, 15, 'rgba(232,217,174,0.85)', 'center', 700, 'Verdana, sans-serif');
    fillRR(ctx, x, SLOT.y, SLOT.size, SLOT.size, 9,
      selected ? '#5a4218' : 'rgba(247,236,210,0.09)',
      selected ? '#ffd982' : 'rgba(201,151,63,0.55)', selected ? 3 : 1.8);
    if (itemId) drawItemIcon(ctx, itemId, x + SLOT.size / 2, SLOT.y + SLOT.size / 2 + 1, 0.92);
  }
  // Right zone of the strip: the current message while it is fresh, else the
  // selected item's name and blurb. Nothing here sits over the room.
  const messageFresh = state.message && state.mode === 'explore'
    && (state.frozen || state.elapsedMs < state.messageUntil);
  if (messageFresh) {
    ctx.font = "italic 600 15.5px Georgia, serif";
    const lines = wrapLines(ctx, state.message, 300);
    const startY = 684 - (lines.length - 1) * 10;
    lines.forEach((line, i) => {
      text(ctx, line, 1012, startY + i * 20, 15.5, '#f7ecd2', 'center', 600);
    });
  } else if (state.selectedItem) {
    text(ctx, ITEMS[state.selectedItem].name, 1012, 676, 18, '#ffd982', 'center', 700);
    text(ctx, ITEMS[state.selectedItem].blurb, 1012, 700, 14.5, '#b8a888', 'center');
  }
  fillRR(ctx, JOURNAL_BTN.x, JOURNAL_BTN.y, JOURNAL_BTN.w, JOURNAL_BTN.h, 9,
    state.overlay === 'journal' ? '#5a4218' : '#2e5a5c', PALETTE.brass, 2);
  text(ctx, 'JOURNAL', JOURNAL_BTN.x + JOURNAL_BTN.w / 2, JOURNAL_BTN.y + JOURNAL_BTN.h / 2 + 1,
    16, '#f7ecd2', 'center', 700, 'Verdana, sans-serif');
  fillRR(ctx, 1176, 662, 80, 44, 9, '#2e5a5c', PALETTE.brass, 2);
  text(ctx, 'HINT', 1216, 685, 17, '#f7ecd2', 'center', 700, 'Verdana, sans-serif');
}

export function drawItemIcon(ctx, itemId, cx, cy, s = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  if (itemId === 'cabinetKey' || itemId === 'rustyKey') {
    const metal = itemId === 'cabinetKey' ? PALETTE.brass : '#8a5a3a';
    ctx.strokeStyle = metal;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(-11, -8, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(17, 15); ctx.stroke();
    ctx.lineWidth = 4.4;
    ctx.beginPath(); ctx.moveTo(10, 9); ctx.lineTo(17, 4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(15, 14); ctx.lineTo(22, 9); ctx.stroke();
    if (itemId === 'rustyKey') {
      ctx.fillStyle = 'rgba(160,80,40,0.8)';
      for (const [px, py] of [[-14, -12], [2, 4], [13, 12]]) {
        ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (itemId === 'tornNote') {
    ctx.rotate(-0.08);
    paperSheet(ctx, -17, -20, 34, 40);
    ctx.strokeStyle = 'rgba(74,58,34,0.8)'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo(-11, -10 + i * 8); ctx.lineTo(11 - seeded(i + 3) * 9, -10 + i * 8); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(107,82,48,0.8)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(6, 20); ctx.lineTo(17, 9); ctx.stroke();
  } else if (itemId === 'signalCard') {
    paperSheet(ctx, -20, -15, 40, 30);
    ctx.fillStyle = PALETTE.red;
    ctx.fillRect(-15, -10, 19, 6);
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath(); ctx.arc(-10, 2, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(-10, 2, 4.2, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = PALETTE.green;
    ctx.fillRect(-15, 8, 26, 6);
  } else if (itemId === 'matches') {
    fillRR(ctx, -19, -13, 38, 26, 4, '#7a2e28', '#4c1a16', 2);
    fillRR(ctx, -19, -13, 38, 9, 4, '#e3b65c', '#5e4212', 1.6);
    for (let i = 0; i < 3; i++) {
      const mx = -9 + i * 9;
      ctx.strokeStyle = '#e8d9ae'; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(mx, 10); ctx.lineTo(mx + 3, -6); ctx.stroke();
      ctx.fillStyle = '#c8402e';
      ctx.beginPath(); ctx.arc(mx + 3.4, -8, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (itemId === 'oilCan') {
    const body = ctx.createLinearGradient(-14, 0, 14, 0);
    body.addColorStop(0, '#6e7a82'); body.addColorStop(0.5, '#aeb8bf'); body.addColorStop(1, '#5d686f');
    fillRR(ctx, -14, -6, 28, 26, 5, body, '#454e55', 2.2);
    ctx.beginPath();
    ctx.moveTo(-4, -6); ctx.lineTo(12, -22); ctx.lineTo(18, -17); ctx.lineTo(4, -4);
    ctx.closePath(); ctx.fillStyle = '#8a959d'; ctx.fill();
    ctx.strokeStyle = '#454e55'; ctx.lineWidth = 1.8; ctx.stroke();
    ctx.strokeStyle = '#454e55'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(-15, 6, 8, Math.PI * 0.5, Math.PI * 1.6); ctx.stroke();
    ctx.fillStyle = '#e3b65c';
    ctx.beginPath(); ctx.arc(0, 7, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#5e4212';
    ctx.beginPath(); ctx.arc(0, 7, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Mist on the inside of the storm window, lower-left pane, clear of the moon.
// Wiping it (click the window) fades the patch and brings up Ansel's
// finger-writing: the room's second hidden-in-plain-sight clue.
function drawCondensation(ctx, state, x, y, w, h) {
  const wipe = state.condensation;
  const cx = x + 52;
  const cy = y + 198;
  if (wipe < 1) {
    const mist = ctx.createRadialGradient(cx, cy, 8, cx, cy, 66);
    mist.addColorStop(0, `rgba(222,238,244,${0.52 * (1 - wipe)})`);
    mist.addColorStop(0.75, `rgba(205,228,238,${0.34 * (1 - wipe)})`);
    mist.addColorStop(1, 'rgba(205,228,238,0)');
    ctx.fillStyle = mist;
    ctx.beginPath(); ctx.ellipse(cx, cy, 46, 52, 0.12, 0, Math.PI * 2); ctx.fill();
    // drip trails running out of the patch
    ctx.strokeStyle = `rgba(215,235,242,${0.4 * (1 - wipe)})`;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const dx = cx - 34 + i * 22 + seeded(i + 31) * 8;
      ctx.beginPath();
      ctx.moveTo(dx, cy + 40);
      ctx.quadraticCurveTo(dx + 3, cy + 62, dx, cy + 74 + seeded(i + 47) * 16);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }
  // the writing itself: ghostly under mist, plain once wiped
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.07);
  ctx.shadowColor = `rgba(10,24,34,${0.55 * wipe})`;
  ctx.shadowBlur = 3;
  text(ctx, 'oil before', 0, -13, 19, `rgba(242,250,252,${0.14 + wipe * 0.82})`, 'center', 600);
  text(ctx, 'flame. — A.', 0, 13, 19, `rgba(242,250,252,${0.14 + wipe * 0.82})`, 'center', 600);
  ctx.restore();
}

// Moth the keeper's cat, sitting on the rug clear of the pedestal. Her pose is
// decided by systems/cat.js; here she only has to read as a cat in a thumbnail:
// ginger coat, cream chest, ears and tail doing the acting.
function drawCat(ctx, state) {
  const mood = catMood(state);
  const cx = 444;
  const base = 628;
  const breathe = 1 + Math.sin(state.frame * 0.055) * 0.016;
  const crouch = mood === 'crouch' ? 0.8 : mood === 'sleep' ? 0.72 : 1;
  const arch = mood === 'startle' ? 1.06 : 1;
  // soft shadow on the rug
  ctx.fillStyle = 'rgba(20,10,4,0.4)';
  ctx.beginPath(); ctx.ellipse(cx, base + 4, 52, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(cx, base);
  ctx.scale(1, crouch * breathe * arch);
  const coat = '#c97b3d';
  const coatDark = '#9a5526';
  const cream = '#f2dfc0';
  const outline = '#5e3418';
  // tail wrapping round her paws, tip flicking on a seeded beat
  const flick = Math.sin(state.frame * 0.13) * 4 + (Math.sin(state.frame * 0.021) > 0.92 ? 7 : 0);
  ctx.strokeStyle = mood === 'startle' ? coatDark : coat;
  ctx.lineWidth = mood === 'startle' ? 17 : 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-34, -16);
  ctx.quadraticCurveTo(-52, 2, -18, 4);
  ctx.quadraticCurveTo(22, 6, 40, -4 + flick * 0.4);
  ctx.stroke();
  ctx.strokeStyle = coatDark;
  ctx.lineWidth = 4;
  for (const tx of [-30, -6, 18]) {
    ctx.beginPath(); ctx.moveTo(tx, 7); ctx.lineTo(tx + 4, -3); ctx.stroke();
  }
  ctx.lineCap = 'butt';
  // haunches + body
  ctx.fillStyle = coat;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(0, -34, 40, 38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // cream chest
  ctx.fillStyle = cream;
  ctx.beginPath(); ctx.ellipse(4, -30, 19, 30, 0, 0, Math.PI * 2); ctx.fill();
  // back stripes
  ctx.strokeStyle = coatDark;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-34 + i * 4, -52 + i * 14);
    ctx.quadraticCurveTo(-22, -48 + i * 14, -14, -54 + i * 14);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
  // front legs + paws
  ctx.fillStyle = coat;
  for (const lx of [-13, 13]) {
    fillRR(ctx, lx - 8, -34, 16, 34, 7, coat, outline, 2.4);
    ctx.fillStyle = cream;
    ctx.beginPath(); ctx.ellipse(lx, -2, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = outline; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(lx, -2, 10, 6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = coat;
  }
  // head: turns toward the horn when startled, up at the lamp when it dies
  const headX = mood === 'startle' ? 15 : mood === 'lampWatch' ? 10 : 12;
  const headY = mood === 'sleep' ? -58 : -84;
  ctx.save();
  ctx.translate(headX, headY);
  if (mood === 'lampWatch') ctx.rotate(0.14);
  if (mood === 'sleep') ctx.rotate(-0.1);
  // ears: flat in a gust, tall at the horn, soft at rest
  const earH = mood === 'crouch' ? 8 : mood === 'startle' ? 30 : 22;
  const earSpread = mood === 'crouch' ? 30 : 21;
  for (const side of [-1, 1]) {
    ctx.fillStyle = coat;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(side * 10, -14);
    ctx.lineTo(side * earSpread, -14 - earH);
    ctx.lineTo(side * 27, -2);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e8a7a0';
    ctx.beginPath();
    ctx.moveTo(side * 15, -13);
    ctx.lineTo(side * (earSpread - 3), -13 - earH * 0.62);
    ctx.lineTo(side * 24, -5);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = coat;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // forehead stripes + cream muzzle
  ctx.strokeStyle = coatDark;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  for (const sx of [-11, 0, 11]) {
    ctx.beginPath(); ctx.moveTo(sx, -24); ctx.lineTo(sx, -15); ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.fillStyle = cream;
  ctx.beginPath(); ctx.ellipse(0, 11, 15, 11, 0, 0, Math.PI * 2); ctx.fill();
  // eyes by mood
  const pupilDx = mood === 'startle' ? 3.6 : mood === 'lampWatch' ? 3.2 : 4.1;
  const pupilDy = mood === 'lampWatch' ? -3 : 0;
  for (const side of [-1, 1]) {
    const ex = side * 11;
    if (mood === 'sleep' || mood === 'crouch') {
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex - 6, -3);
      ctx.quadraticCurveTo(ex, mood === 'sleep' ? 1 : -6, ex + 6, -3);
      ctx.stroke();
      ctx.lineCap = 'butt';
    } else {
      ctx.fillStyle = mood === 'startle' ? '#ffffff' : '#7fae4c';
      ctx.beginPath(); ctx.ellipse(ex, -4, mood === 'startle' ? 7 : 6, mood === 'startle' ? 8 : 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = outline; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.ellipse(ex, -4, mood === 'startle' ? 7 : 6, mood === 'startle' ? 8 : 7, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#1d1408';
      ctx.beginPath(); ctx.ellipse(ex + pupilDx, -4 + pupilDy, mood === 'startle' ? 2.2 : 2.8, 5, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
  // nose + mouth + whiskers
  ctx.fillStyle = '#c96a6a';
  ctx.beginPath();
  ctx.moveTo(-4, 7); ctx.lineTo(4, 7); ctx.lineTo(0, 12);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(-4, 16, -8, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 12); ctx.quadraticCurveTo(4, 16, 8, 14); ctx.stroke();
  ctx.strokeStyle = 'rgba(247,236,210,0.85)';
  ctx.lineWidth = 1.6;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(side * 12, 9 + i * 3);
      ctx.lineTo(side * 34, 5 + i * 5);
      ctx.stroke();
    }
  }
  ctx.restore();
  ctx.restore();
  if (mood === 'sleep') {
    text(ctx, 'z', cx + 44, base - 74 + Math.sin(state.frame * 0.05) * 3, 20, 'rgba(247,236,210,0.8)', 'center', 700);
    text(ctx, 'z', cx + 58, base - 92 + Math.sin(state.frame * 0.05 + 1) * 3, 15, 'rgba(247,236,210,0.55)', 'center', 700);
  }
}
