// journal.js — the clue journal overlay, two views: the clue list (every clue
// found, with its text) and the deduction graph (the chain as lit nodes and
// connecting lines, so the player can see how the room answers itself).
// Opened with the JOURNAL button or J; tabs switch views; J/Esc closes.

import { PALETTE, fillRR, text } from '../scene/paint.js';
import { CLUES, clueProgress } from '../puzzles/clueGraph.js';
import { ringsCorrect } from '../puzzles/locks.js';

// Tab geometry, shared with overlays.js so drawing and hit-testing agree.
export const JOURNAL_TABS = [
  { id: 'journal-clues', tab: 'clues', x: 470, y: 132, w: 150, h: 38, label: 'CLUES' },
  { id: 'journal-graph', tab: 'graph', x: 636, y: 132, w: 174, h: 38, label: 'DEDUCTION' },
];

export function drawJournal(ctx, state, panel) {
  const { found, total } = clueProgress(state);
  text(ctx, 'CLUE JOURNAL', 640, panel.y + 38, 30, '#f7ecd2', 'center', 700);
  for (const tab of JOURNAL_TABS) {
    const active = state.journalTab === tab.tab;
    fillRR(ctx, tab.x, tab.y, tab.w, tab.h, 9,
      active ? '#5a4218' : 'rgba(247,236,210,0.08)', PALETTE.brass, active ? 2.6 : 1.6);
    text(ctx, tab.label, tab.x + tab.w / 2, tab.y + tab.h / 2 + 1, 16,
      active ? '#ffd982' : '#cbb98a', 'center', 700, 'Verdana, sans-serif');
  }
  if (state.journalTab === 'graph') drawDeductionGraph(ctx, state);
  else drawClueList(ctx, state, panel, found, total);
}

function drawClueList(ctx, state, panel, found, total) {
  text(ctx, `What the room has told you so far · ${found} of ${total} clues found`,
    640, panel.y + 108, 16.5, '#cbb98a', 'center');
  const x = panel.x + 44;
  const w = panel.w - 88;
  const rowH = 38;
  const top = panel.y + 128;
  CLUES.forEach((clue, i) => {
    const ry = top + i * rowH;
    const known = Boolean(state.seen[clue.id]);
    ctx.strokeStyle = 'rgba(201,151,63,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, ry + rowH - 4); ctx.lineTo(x + w, ry + rowH - 4); ctx.stroke();
    ctx.fillStyle = known ? PALETTE.green : '#5a4632';
    ctx.beginPath(); ctx.arc(x + 14, ry + 15, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(x + 14, ry + 15, 11, 0, Math.PI * 2); ctx.stroke();
    text(ctx, known ? '✓' : String(i + 1), x + 14, ry + 16, 12.5, '#ffffff', 'center', 700, 'Verdana, sans-serif');
    if (known) {
      text(ctx, clue.title, x + 40, ry + 9, 16, '#ffd982', 'left', 700);
      text(ctx, clue.text, x + 40, ry + 26, 14.5, '#e8d9ae', 'left');
    } else {
      text(ctx, 'Unknown clue', x + 40, ry + 9, 16, '#8a7a5c', 'left', 700);
      text(ctx, '— not yet found —', x + 40, ry + 26, 14.5, '#8a7a5c', 'left');
    }
  });
}

// The deduction graph: twelve nodes in chain order; a node lights when its
// step is done, so the whole solution reads as one connected argument.
function graphNodes(state) {
  return [
    { label: 'TIDE TICK', sub: 'Night 4·1·7', lit: state.seen.tideChart },
    { label: 'DRAWER DIAL', sub: '4-1-7', lit: state.locks.drawer.open },
    { label: 'KEY · NOTE', sub: '+ matches', lit: state.locks.drawer.open },
    { label: 'SCHEDULE CARD', sub: '3 long·9·2', lit: state.seen.scheduleCard },
    { label: 'NOTE ORDER', sub: 'long, short, bells', lit: state.seen.tornNote },
    { label: 'HORN KEYPAD', sub: '3-9-2', lit: state.locks.hornBox.open },
    { label: 'SIGNAL CARD', sub: 'count flashes', lit: state.seen.signalCard },
    { label: 'HATCH RINGS', sub: 'red3·white1·green4', lit: ringsCorrect(state) },
    { label: 'OIL CAN', sub: 'on the crate', lit: state.opened.oilCan || state.inventory.includes('oilCan') },
    { label: 'OIL PEDESTAL', sub: 'can on rings', lit: state.beacon.oiled },
    { label: 'LIGHT IT', sub: 'matches', lit: state.beacon.lit },
    { label: 'PULL CHAIN', sub: 'signal out', lit: state.win },
  ];
}

function drawDeductionGraph(ctx, state) {
  const nodes = graphNodes(state);
  const cols = [468, 640, 812];
  const rows = [222, 300, 378, 456];
  const pos = nodes.map((node, i) => ({ ...node, x: cols[i % 3], y: rows[Math.floor(i / 3)] }));
  // connecting lines first, under the nodes: across each row, then down
  ctx.lineWidth = 3;
  for (let i = 0; i < pos.length - 1; i++) {
    const a = pos[i];
    const b = pos[i + 1];
    ctx.strokeStyle = a.lit && b.lit ? PALETTE.green : 'rgba(201,151,63,0.45)';
    ctx.beginPath();
    if (a.y === b.y) {
      ctx.moveTo(a.x + 78, a.y);
      ctx.lineTo(b.x - 82, b.y);
    } else {
      // elbow down from the end of one row to the start of the next
      ctx.moveTo(a.x, a.y + 24);
      ctx.lineTo(a.x, a.y + 39);
      ctx.lineTo(b.x, b.y - 39);
      ctx.lineTo(b.x, b.y - 24);
    }
    ctx.stroke();
    // arrowhead at the target
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    if (a.y === b.y) {
      ctx.moveTo(b.x - 78, b.y);
      ctx.lineTo(b.x - 90, b.y - 6);
      ctx.lineTo(b.x - 90, b.y + 6);
    } else {
      ctx.moveTo(b.x, b.y - 20);
      ctx.lineTo(b.x - 6, b.y - 32);
      ctx.lineTo(b.x + 6, b.y - 32);
    }
    ctx.closePath(); ctx.fill();
  }
  for (const node of pos) {
    fillRR(ctx, node.x - 76, node.y - 23, 152, 46, 10,
      node.lit ? '#2e5a3c' : 'rgba(247,236,210,0.07)',
      node.lit ? '#ffd982' : 'rgba(201,151,63,0.55)', node.lit ? 2.4 : 1.6);
    text(ctx, node.label, node.x, node.y - 8, 15.5,
      node.lit ? '#ffffff' : '#a8936a', 'center', 700, 'Verdana, sans-serif');
    text(ctx, node.sub, node.x, node.y + 11, 13.5,
      node.lit ? '#ffd982' : '#8a7a5c', 'center');
  }
  text(ctx, 'Lit nodes are proven. Follow the line to what the room wants next.',
    640, 510, 15.5, '#cbb98a', 'center');
}
