// keeper.js — Ansel Vire in the foreground: the room's hero figure. Yellow
// oilskin and a lit lantern against the storm teal, cropped by the right
// frame edge, gaze up at the hatch. Drawn above the light mask so he stays
// readable; his coat, scarf and lantern answer the gusts.

import { fillRR } from './paint.js';

function flicker(frame) {
  return 0.93 + 0.045 * Math.sin(frame * 0.11) + 0.025 * Math.sin(frame * 0.043 + 1.7);
}

export const KEEPER_LINES = [
  'Ansel lifts the lantern toward the rings. "Read the room, then trust it."',
  '"Three locks, one night," Ansel says. "The storm keeps the rest."',
  'Ansel nods at the tide chart. "Pencil never lies. People misread."',
  '"Old Bell counts honest," Ansel says. "Long, short, bells."',
  'Ansel watches the hatch seam glow. "Oil before flame. Always."',
  '"Moth supervises," Ansel says. "I merely keep the light."',
];

export function keeperLine(clicks) {
  return KEEPER_LINES[Math.abs(clicks) % KEEPER_LINES.length];
}

export function drawKeeper(ctx, state) {
  const gust = state.gustStrength || 0;
  const sway = Math.sin(state.frame * 0.09) * (2 + gust * 7);
  const breathe = Math.sin(state.frame * 0.045) * 2;
  const outline = '#4a2c08';

  // ground shadow anchoring the foreground figure
  ctx.fillStyle = 'rgba(12,6,2,0.45)';
  ctx.beginPath(); ctx.ellipse(1216, 644, 92, 13, 0, 0, Math.PI * 2); ctx.fill();

  // oilskin coat: a big cropped trapezoid, hem worrying in the gust
  const coat = ctx.createLinearGradient(1140, 0, 1280, 0);
  coat.addColorStop(0, '#f2b21e');
  coat.addColorStop(0.55, '#e09a10');
  coat.addColorStop(1, '#b8760a');
  ctx.fillStyle = coat;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(1186, 402 + breathe);
  ctx.quadraticCurveTo(1158, 470, 1150 + sway, 648);
  ctx.lineTo(1280, 648);
  ctx.lineTo(1280, 386 + breathe);
  ctx.quadraticCurveTo(1236, 378 + breathe, 1186, 402 + breathe);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // coat shading, seams, storm flap and brass toggles
  ctx.strokeStyle = 'rgba(122,74,6,0.65)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1218, 420 + breathe); ctx.quadraticCurveTo(1208, 530, 1214 + sway * 0.5, 646); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1186, 402 + breathe); ctx.quadraticCurveTo(1172, 520, 1178 + sway, 646); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const ty = 462 + i * 58 + breathe;
    ctx.strokeStyle = '#7a4a06'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(1198, ty); ctx.lineTo(1232, ty + 4); ctx.stroke();
    ctx.fillStyle = '#5e4212';
    ctx.beginPath(); ctx.ellipse(1215, ty + 2, 11, 5, 0.1, 0, Math.PI * 2); ctx.fill();
  }
  // gold rim light down the lamp side of the coat
  ctx.strokeStyle = 'rgba(255,226,150,0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(1186, 404 + breathe);
  ctx.quadraticCurveTo(1160, 472, 1153 + sway, 644);
  ctx.stroke();

  // coat pocket + brass buttons down the storm flap
  fillRR(ctx, 1226, 548 + breathe, 44, 36, 5, 'rgba(160,104,8,0.55)', 'rgba(122,74,6,0.8)', 2.6);
  ctx.beginPath(); ctx.moveTo(1226, 560 + breathe); ctx.lineTo(1270, 560 + breathe); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#e3b65c'; ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(1246, 452 + i * 42 + breathe, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // forearm truly extended: shoulder -> elbow -> hand held out toward the
  // ring dial, lantern raised clear of the keypad, glow thrown left
  const handX = 1126 + sway * 0.6;
  const handY = 414 + breathe * 0.5;
  const throwGlow = ctx.createRadialGradient(handX, handY + 48, 10, handX - 90, handY + 52, 240);
  throwGlow.addColorStop(0, 'rgba(255,206,110,0.34)');
  throwGlow.addColorStop(1, 'rgba(255,180,70,0)');
  ctx.fillStyle = throwGlow;
  ctx.beginPath(); ctx.ellipse(handX - 80, handY + 52, 240, 120, -0.08, 0, Math.PI * 2); ctx.fill();
  // dark outline pass first so the sleeve separates from coat and cabinet
  ctx.strokeStyle = '#6e4406';
  ctx.lineWidth = 40; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1214, 438 + breathe); ctx.quadraticCurveTo(1164, 472, 1150, 468); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1156, 470); ctx.quadraticCurveTo(1136, 442, handX + 2, handY + 4); ctx.stroke();
  ctx.strokeStyle = '#d98f0e';
  ctx.lineWidth = 32;
  ctx.beginPath(); ctx.moveTo(1214, 438 + breathe); ctx.quadraticCurveTo(1164, 472, 1150, 468); ctx.stroke();
  ctx.strokeStyle = '#f0ac22';
  ctx.lineWidth = 25;
  ctx.beginPath(); ctx.moveTo(1156, 470); ctx.quadraticCurveTo(1136, 442, handX + 2, handY + 4); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,232,170,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(1206, 426 + breathe); ctx.quadraticCurveTo(1166, 456, 1152, 454); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1154, 456); ctx.quadraticCurveTo(1138, 434, handX + 6, handY - 6); ctx.stroke();
  // cuff + fingers wrapped over the lantern bail, readable at thumbnail size
  ctx.strokeStyle = '#8a5a08'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(handX + 22, handY + 10); ctx.lineTo(handX + 10, handY - 4); ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.fillStyle = '#e0aa72';
  ctx.strokeStyle = outline; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(handX, handY, 15, 12, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(122,74,40,0.85)'; ctx.lineWidth = 2.2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(handX - 8 + i * 7, handY - 9); ctx.quadraticCurveTo(handX - 6 + i * 7, handY + 2, handX - 9 + i * 7, handY + 8); ctx.stroke();
  }
  drawLantern(ctx, handX, handY + 2, state);

  // red scarf: band at the throat, tail streaming in the gust
  ctx.fillStyle = '#c22e22';
  ctx.strokeStyle = '#6e130d'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(1188, 392 + breathe);
  ctx.quadraticCurveTo(1224, 376 + breathe, 1262, 390 + breathe);
  ctx.lineTo(1256, 420 + breathe);
  ctx.quadraticCurveTo(1222, 406 + breathe, 1194, 420 + breathe);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1204, 414 + breathe);
  ctx.quadraticCurveTo(1176 - gust * 26, 452 + sway, 1188 - gust * 34, 502 + sway);
  ctx.lineTo(1218, 492 + sway * 0.6);
  ctx.quadraticCurveTo(1214, 452, 1224, 420 + breathe);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // scarf knot at the throat
  ctx.fillStyle = '#a8241a'; ctx.strokeStyle = '#6e130d'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(1212, 416 + breathe, 15, 12, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,180,150,0.6)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(1202, 410 + breathe); ctx.quadraticCurveTo(1212, 404 + breathe, 1222, 412 + breathe); ctx.stroke();
  drawHead(ctx, breathe);
}

function drawHead(ctx, breathe) {
  const outline = '#4a2c08';
  const hx = 1224;
  const hy = 348 + breathe;
  // grey beard first, so the face sits inside it, profile turned to the hatch
  ctx.fillStyle = '#c9c4b8';
  ctx.strokeStyle = '#7d786c'; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(hx - 30, hy - 18);
  ctx.quadraticCurveTo(hx - 44, hy + 34, hx - 18, hy + 62);
  ctx.quadraticCurveTo(hx + 8, hy + 78, hx + 30, hy + 58);
  ctx.quadraticCurveTo(hx + 44, hy + 20, hx + 34, hy - 22);
  ctx.quadraticCurveTo(hx, hy - 38, hx - 30, hy - 18);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(125,120,108,0.7)'; ctx.lineWidth = 2.2;
  for (const bx of [-22, -8, 8, 22]) {
    ctx.beginPath();
    ctx.moveTo(hx + bx, hy + 22);
    ctx.quadraticCurveTo(hx + bx - 3, hy + 44, hx + bx + 2, hy + 60);
    ctx.stroke();
  }
  // face in three-quarter profile, nose toward the rings
  ctx.fillStyle = '#e0aa72';
  ctx.strokeStyle = outline; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.ellipse(hx - 2, hy - 8, 31, 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx - 30, hy - 2); ctx.lineTo(hx - 44, hy + 10); ctx.lineTo(hx - 29, hy + 15);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8a5a34';
  ctx.beginPath(); ctx.arc(hx - 36, hy + 11, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,50,30,0.8)'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - 24, hy + 26); ctx.quadraticCurveTo(hx - 14, hy + 30, hx - 4, hy + 27); ctx.stroke();
  ctx.lineCap = 'butt';
  // weathered cheek + ear
  ctx.fillStyle = 'rgba(192,110,70,0.45)';
  ctx.beginPath(); ctx.ellipse(hx - 16, hy + 12, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9a06b';
  ctx.beginPath(); ctx.ellipse(hx + 24, hy + 2, 8, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // eye looking up-left at the hatch, heavy grey brow above it
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.ellipse(hx - 14, hy - 12, 7.5, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241608';
  ctx.beginPath(); ctx.arc(hx - 17, hy - 15, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8d887c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - 26, hy - 24); ctx.quadraticCurveTo(hx - 12, hy - 30, hx + 2, hy - 25); ctx.stroke();
  ctx.lineCap = 'butt';
  // sou'wester: domed crown, wide brim longer at the back
  const hat = ctx.createLinearGradient(hx - 60, 0, hx + 60, 0);
  hat.addColorStop(0, '#f2b21e'); hat.addColorStop(1, '#c07f08');
  ctx.fillStyle = hat;
  ctx.strokeStyle = outline; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(hx - 34, hy - 34);
  ctx.quadraticCurveTo(hx - 30, hy - 72, hx + 2, hy - 74);
  ctx.quadraticCurveTo(hx + 36, hy - 72, hx + 38, hy - 34);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx - 62, hy - 28);
  ctx.quadraticCurveTo(hx, hy - 46, hx + 66, hy - 22);
  ctx.quadraticCurveTo(hx + 30, hy - 14, hx - 6, hy - 18);
  ctx.quadraticCurveTo(hx - 44, hy - 20, hx - 62, hy - 28);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,238,180,0.9)'; ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(hx - 58, hy - 29);
  ctx.quadraticCurveTo(hx - 10, hy - 43, hx + 40, hy - 30);
  ctx.stroke();
}

function drawLantern(ctx, cx, topY, state) {
  const f = flicker(state.frame);
  // halo first: this is the gold accent the eye lands on
  const halo = ctx.createRadialGradient(cx, topY + 46, 6, cx, topY + 46, 96 * f);
  halo.addColorStop(0, 'rgba(255,214,110,0.55)');
  halo.addColorStop(0.5, 'rgba(255,180,70,0.18)');
  halo.addColorStop(1, 'rgba(255,160,50,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(cx, topY + 46, 96 * f, 0, Math.PI * 2); ctx.fill();
  // bail + cap
  ctx.strokeStyle = '#3a2a0c'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, topY + 8, 17, Math.PI, Math.PI * 2); ctx.stroke();
  fillRR(ctx, cx - 20, topY + 6, 40, 13, 4, '#8a6420', '#4a3208', 2.4);
  // glass body with a living flame
  fillRR(ctx, cx - 23, topY + 19, 46, 58, 9, 'rgba(255,196,92,0.34)', '#4a3208', 3);
  const flame = ctx.createRadialGradient(cx, topY + 50, 2, cx, topY + 50, 30 * f);
  flame.addColorStop(0, '#fff8dc');
  flame.addColorStop(0.45, '#ffc85e');
  flame.addColorStop(1, 'rgba(255,140,40,0)');
  ctx.fillStyle = flame;
  ctx.beginPath(); ctx.ellipse(cx, topY + 48, 14 * f, 24 * f, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(74,50,8,0.85)'; ctx.lineWidth = 3;
  for (const gx of [-23, 0, 23]) {
    ctx.beginPath(); ctx.moveTo(cx + gx, topY + 21); ctx.lineTo(cx + gx, topY + 75); ctx.stroke();
  }
  fillRR(ctx, cx - 26, topY + 77, 52, 14, 5, '#8a6420', '#4a3208', 2.4);
}
