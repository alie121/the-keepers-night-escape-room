// paint.js — small canvas helpers shared by the room renderer and the overlay panels:
// rounded rects, brass plaques, paper, wood grain. All colour, no images, no fonts to load.

export const PALETTE = {
  ink: '#2a1d12',
  paper: '#f2e3c2',
  paperDim: '#e2cf9f',
  brass: '#c9973f',
  brassDark: '#8a6420',
  wood: '#7a4b26',
  woodDark: '#54331a',
  teal: '#2e5a5c',
  cream: '#f7ecd2',
  red: '#c8402e',
  white: '#f4efe2',
  green: '#2e8b57',
};

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function fillRR(ctx, x, y, w, h, r, fill, stroke = null, lineWidth = 2) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
}

// Deterministic pseudo-random in [0,1) from an integer seed: grain and rain never
// change between frames, so screenshots of the same state are byte-stable.
export function seeded(n) {
  let x = (n * 2654435761) >>> 0;
  x ^= x >> 13; x = (x * 1274126177) >>> 0; x ^= x >> 16;
  return (x >>> 0) / 4294967296;
}

export function woodGrain(ctx, x, y, w, h, base, seedBase, planks = 6, vertical = false) {
  ctx.fillStyle = base;
  ctx.fillRect(x, y, w, h);
  const step = (vertical ? w : h) / planks;
  for (let i = 0; i < planks; i++) {
    const t = seeded(seedBase + i);
    ctx.fillStyle = `rgba(${t > 0.5 ? '255,214,150' : '30,16,6'},${0.05 + t * 0.07})`;
    if (vertical) ctx.fillRect(x + i * step, y, step, h);
    else ctx.fillRect(x, y + i * step, w, step);
    ctx.fillStyle = 'rgba(20,10,4,0.45)';
    if (vertical) ctx.fillRect(x + i * step, y, 2, h);
    else ctx.fillRect(x, y + i * step, w, 2);
  }
  ctx.strokeStyle = 'rgba(40,22,8,0.35)';
  ctx.lineWidth = 1;
  for (let i = 0; i < Math.floor(w * h / 9000); i++) {
    const gx = x + seeded(seedBase + 100 + i) * w;
    const gy = y + seeded(seedBase + 200 + i) * h;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.quadraticCurveTo(gx + 14, gy + 3, gx + 30, gy);
    ctx.stroke();
  }
}

export function paperSheet(ctx, x, y, w, h, tilt = 0) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(tilt);
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, PALETTE.paper);
  grad.addColorStop(1, PALETTE.paperDim);
  fillRR(ctx, -w / 2, -h / 2, w, h, 3, grad, '#b89a5e', 1.5);
  ctx.restore();
}

// A small brass name-plate. Labels always sit beside their object, never on top of it.
export function plaque(ctx, cx, y, text, size = 17) {
  ctx.font = `700 ${size}px Georgia, 'Times New Roman', serif`;
  const w = ctx.measureText(text).width + 26;
  const grad = ctx.createLinearGradient(0, y, 0, y + size + 14);
  grad.addColorStop(0, '#e3b65c');
  grad.addColorStop(1, '#a87c2c');
  fillRR(ctx, cx - w / 2, y, w, size + 14, 6, grad, '#5e4212', 2);
  ctx.fillStyle = '#33230a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + (size + 14) / 2 + 1);
  return w;
}

export function text(ctx, str, x, y, size, fill, align = 'left', weight = 400, family = "Georgia, 'Times New Roman', serif") {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = fill;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
