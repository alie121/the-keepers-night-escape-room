// journal.js — the clue journal overlay: every clue the room has given up so far,
// listed with its text; clues not yet found stay blank. Opened with the JOURNAL
// button or the J key, closed with J, Esc, or the panel's close button.

import { PALETTE, fillRR, text } from '../scene/paint.js';
import { CLUES, clueProgress } from '../puzzles/clueGraph.js';

// Draws inside the standard overlay panel rect supplied by overlays.js.
export function drawJournal(ctx, state, panel) {
  const { found, total } = clueProgress(state);
  text(ctx, 'CLUE JOURNAL', 640, panel.y + 42, 32, '#f7ecd2', 'center', 700);
  text(ctx, `What the room has told you so far · ${found} of ${total} clues found`,
    640, panel.y + 76, 17.5, '#cbb98a', 'center');
  const x = panel.x + 44;
  const w = panel.w - 88;
  const rowH = 42;
  const top = panel.y + 104;
  CLUES.forEach((clue, i) => {
    const ry = top + i * rowH;
    const known = Boolean(state.seen[clue.id]);
    // row rule + number pip
    ctx.strokeStyle = 'rgba(201,151,63,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, ry + rowH - 4); ctx.lineTo(x + w, ry + rowH - 4); ctx.stroke();
    ctx.fillStyle = known ? PALETTE.green : '#5a4632';
    ctx.beginPath(); ctx.arc(x + 14, ry + 17, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(x + 14, ry + 17, 12, 0, Math.PI * 2); ctx.stroke();
    text(ctx, known ? '✓' : String(i + 1), x + 14, ry + 18, 13, '#ffffff', 'center', 700, 'Verdana, sans-serif');
    if (known) {
      text(ctx, clue.title, x + 40, ry + 10, 16.5, '#ffd982', 'left', 700);
      text(ctx, clue.text, x + 40, ry + 29, 15, '#e8d9ae', 'left');
    } else {
      text(ctx, 'Unknown clue', x + 40, ry + 10, 16.5, '#8a7a5c', 'left', 700);
      text(ctx, '— not yet found —', x + 40, ry + 29, 15, '#8a7a5c', 'left');
    }
  });
  // a small brass clasp under the last row, like a notebook latch
  fillRR(ctx, 640 - 34, top + CLUES.length * rowH + 2, 68, 14, 6, '#8a6420', '#5e4212', 1.6);
}
