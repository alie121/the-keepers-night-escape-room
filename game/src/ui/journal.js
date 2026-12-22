// journal.js — the clue journal overlay, three views: the clue list (every clue
// found, with its text), the deduction graph (the chain as lit nodes and
// connecting lines, so the player can see how the room answers itself) and the
// keeper medals. Opened with the JOURNAL button or J; tabs switch; J/Esc closes.

import { PALETTE, fillRR, text } from '../scene/paint.js';
import { cluesFor, clueProgress } from '../puzzles/clueGraph.js';
import { ringsCorrect } from '../puzzles/locks.js';
import { evaluateMedals, medalCount } from '../systems/medals.js';

// Tab geometry, shared with overlays.js so drawing and hit-testing agree.
export const JOURNAL_TABS = [
  { id: 'journal-clues', tab: 'clues', x: 386, y: 132, w: 140, h: 38, label: 'CLUES' },
  { id: 'journal-graph', tab: 'graph', x: 538, y: 132, w: 164, h: 38, label: 'DEDUCTION' },
  { id: 'journal-medals', tab: 'medals', x: 714, y: 132, w: 140, h: 38, label: 'MEDALS' },
];

export function drawJournal(ctx, state, panel) {
  const { found, total } = clueProgress(state);
  text(ctx, 'CLUE JOURNAL', 640, panel.y + 38, 30, '#f7ecd2', 'center', 700);
  text(ctx, `Night seed #${state.seed}`, 884, panel.y + 38, 15, '#a8936a', 'right', 700, 'Verdana, sans-serif');
  for (const tab of JOURNAL_TABS) {
    const active = state.journalTab === tab.tab;
    fillRR(ctx, tab.x, tab.y, tab.w, tab.h, 9,
      active ? '#5a4218' : 'rgba(247,236,210,0.08)', PALETTE.brass, active ? 2.6 : 1.6);
    text(ctx, tab.label, tab.x + tab.w / 2, tab.y + tab.h / 2 + 1, 16,
      active ? '#ffd982' : '#cbb98a', 'center', 700, 'Verdana, sans-serif');
  }
  if (state.journalTab === 'graph') drawDeductionGraph(ctx, state);
  else if (state.journalTab === 'medals') drawMedals(ctx, state, panel);
  else drawClueList(ctx, state, panel, found, total);
}

function drawClueList(ctx, state, panel, found, total) {
  text(ctx, `What the room has told you so far · ${found} of ${total} clues found`,
    640, panel.y + 104, 16.5, '#cbb98a', 'center');
  const x = panel.x + 44;
  const w = panel.w - 88;
  const rowH = 34;
  const top = panel.y + 122;
  cluesFor(state.codes).forEach((clue, i) => {
    const ry = top + i * rowH;
    const known = Boolean(state.seen[clue.id]);
    ctx.strokeStyle = 'rgba(201,151,63,0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, ry + rowH - 4); ctx.lineTo(x + w, ry + rowH - 4); ctx.stroke();
    ctx.fillStyle = known ? PALETTE.green : '#5a4632';
    ctx.beginPath(); ctx.arc(x + 14, ry + 14, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.brass; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(x + 14, ry + 14, 11, 0, Math.PI * 2); ctx.stroke();
    text(ctx, known ? '✓' : String(i + 1), x + 14, ry + 15, 12.5, '#ffffff', 'center', 700, 'Verdana, sans-serif');
    if (known) {
      text(ctx, clue.title, x + 40, ry + 8, 16, '#ffd982', 'left', 700);
      text(ctx, clue.text, x + 40, ry + 25, 14.5, '#e8d9ae', 'left');
    } else {
      text(ctx, 'Unknown clue', x + 40, ry + 8, 16, '#8a7a5c', 'left', 700);
      text(ctx, '— not yet found —', x + 40, ry + 25, 14.5, '#8a7a5c', 'left');
    }
  });
  if (state.lenses.sorted) {
    const ry = top + cluesFor(state.codes).length * rowH;
    text(ctx, '★ Bonus — lenses sorted: red, white, green, as Old Bell rings them.',
      x + 40, ry + 16, 15, '#ffd982', 'left', 700);
  }
}

// The deduction graph: thirteen nodes in chain order, snaking down the panel;
// a node lights when its step is done, so the whole solution reads as one
// connected argument. Node subtitles state this night's seeded numbers.
function graphNodes(state) {
  const { drawer, horn, rings } = state.codes;
  return [
    { label: 'TIDE TICK', sub: `Night ${drawer[0]}·${drawer[1]}·${drawer[2]}`, lit: state.seen.tideChart },
    { label: 'DRAWER DIAL', sub: drawer.join('-'), lit: state.locks.drawer.open },
    { label: 'KEY · NOTE', sub: '+ matches', lit: state.locks.drawer.open },
    { label: 'SCHEDULE CARD', sub: `${horn[0]} long·${horn[1]}·${horn[2]}`, lit: state.seen.scheduleCard },
    { label: 'NOTE ORDER', sub: 'long, short, bells', lit: state.seen.tornNote },
    { label: 'HORN KEYPAD', sub: horn.join('-'), lit: state.locks.hornBox.open },
    { label: 'SIGNAL CARD', sub: 'count flashes', lit: state.seen.signalCard },
    { label: 'HATCH RINGS', sub: `red${rings[0]}·white${rings[1]}·green${rings[2]}`, lit: ringsCorrect(state) },
    { label: 'WINDOW WRITING', sub: 'oil before flame', lit: state.seen.windowWriting },
    { label: 'OIL CAN', sub: 'on the crate', lit: state.opened.oilCan || state.inventory.includes('oilCan') },
    { label: 'OIL PEDESTAL', sub: 'can on rings', lit: state.beacon.oiled },
    { label: 'LIGHT IT', sub: 'matches', lit: state.beacon.lit },
    { label: 'PULL CHAIN', sub: 'signal out', lit: state.win },
  ];
}

function drawDeductionGraph(ctx, state) {
  const nodes = graphNodes(state);
  const cols = [468, 640, 812];
  const rows = [216, 282, 348, 414, 480];
  // snake layout: alternate rows run right-to-left so the chain never jumps
  const pos = nodes.map((node, i) => {
    const row = Math.floor(i / 3);
    const colInRow = i % 3;
    const col = row % 2 === 0 ? colInRow : 2 - colInRow;
    const lastAlone = i === nodes.length - 1 && nodes.length % 3 === 1;
    return { ...node, x: lastAlone ? 640 : cols[col], y: rows[row] };
  });
  text(ctx, 'Lit nodes are proven. Follow the line to what the room wants next.',
    640, 186, 15.5, '#cbb98a', 'center');
  ctx.lineWidth = 3;
  for (let i = 0; i < pos.length - 1; i++) {
    const a = pos[i];
    const b = pos[i + 1];
    ctx.strokeStyle = a.lit && b.lit ? PALETTE.green : 'rgba(201,151,63,0.45)';
    ctx.fillStyle = ctx.strokeStyle;
    ctx.beginPath();
    if (a.y === b.y) {
      const dir = Math.sign(b.x - a.x);
      ctx.moveTo(a.x + dir * 78, a.y);
      ctx.lineTo(b.x - dir * 82, b.y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(b.x - dir * 78, b.y);
      ctx.lineTo(b.x - dir * 90, b.y - 6);
      ctx.lineTo(b.x - dir * 90, b.y + 6);
    } else {
      // elbow: down from a, across to b's column, then down into b
      const midY = (a.y + b.y) / 2;
      ctx.moveTo(a.x, a.y + 22);
      ctx.lineTo(a.x, midY);
      ctx.lineTo(b.x, midY);
      ctx.lineTo(b.x, b.y - 22);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(b.x, b.y - 18);
      ctx.lineTo(b.x - 6, b.y - 30);
      ctx.lineTo(b.x + 6, b.y - 30);
    }
    ctx.closePath(); ctx.fill();
  }
  for (const node of pos) {
    fillRR(ctx, node.x - 76, node.y - 21, 152, 42, 10,
      node.lit ? '#2e5a3c' : 'rgba(247,236,210,0.07)',
      node.lit ? '#ffd982' : 'rgba(201,151,63,0.55)', node.lit ? 2.4 : 1.6);
    text(ctx, node.label, node.x, node.y - 7, 15,
      node.lit ? '#ffffff' : '#a8936a', 'center', 700, 'Verdana, sans-serif');
    text(ctx, node.sub, node.x, node.y + 10, 13.5,
      node.lit ? '#ffd982' : '#8a7a5c', 'center');
  }
}

// Keeper medals: six honours, lit once earned, dim with their condition until
// then. They persist across Play Again nights for the whole session.
function drawMedals(ctx, state, panel) {
  const medals = evaluateMedals(state);
  text(ctx, `Honours for how the night was kept · ${medalCount(state)} of ${medals.length} earned`,
    640, panel.y + 104, 16.5, '#cbb98a', 'center');
  medals.forEach((medal, i) => {
    const cx = 492 + (i % 2) * 296;
    const cy = panel.y + 168 + Math.floor(i / 2) * 112;
    fillRR(ctx, cx - 138, cy - 48, 276, 96, 12,
      medal.earned ? 'rgba(46,90,60,0.55)' : 'rgba(247,236,210,0.06)',
      medal.earned ? '#ffd982' : 'rgba(201,151,63,0.45)', medal.earned ? 2.4 : 1.6);
    // medallion
    const mx = cx - 96;
    const grad = ctx.createRadialGradient(mx - 6, cy - 8, 4, mx, cy, 30);
    if (medal.earned) { grad.addColorStop(0, '#ffe9a8'); grad.addColorStop(1, '#a87c2c'); }
    else { grad.addColorStop(0, '#6a5a44'); grad.addColorStop(1, '#453a2c'); }
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.arc(mx, cy, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = medal.earned ? '#5e4212' : 'rgba(201,151,63,0.5)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(mx, cy, 27, 0, Math.PI * 2); ctx.stroke();
    text(ctx, medal.earned ? '★' : '?', mx, cy + 1, 26,
      medal.earned ? '#33230a' : '#a8936a', 'center', 700, 'Verdana, sans-serif');
    text(ctx, medal.title, cx - 56, cy - 22, 18,
      medal.earned ? '#ffd982' : '#a8936a', 'left', 700);
    // condition, wrapped by hand to the card width
    const words = medal.condition.split(' ');
    const lines = [];
    let line = '';
    ctx.font = "400 14.5px Georgia, 'Times New Roman', serif";
    for (const word of words) {
      if (ctx.measureText(`${line} ${word}`).width > 178 && line) { lines.push(line); line = word; }
      else line = line ? `${line} ${word}` : word;
    }
    if (line) lines.push(line);
    lines.slice(0, 3).forEach((l, j) => {
      text(ctx, l, cx - 56, cy + 2 + j * 19, 14.5,
        medal.earned ? '#e8d9ae' : '#8a7a5c', 'left');
    });
  });
  text(ctx, 'Medals stay lit across nights. Play Again deals a new seed — and new codes.',
    640, panel.y + 462, 15, '#a8936a', 'center');
}
