// grade.js — the keeper grade: how well the night was kept, scored from time,
// lock attempts, hints used, tide remaining and oil remaining. Soft pressure
// only: a full tide caps the grade, nothing ever ends the game early.

export function keeperGrade(state) {
  const attempts = state.locks.drawer.attempts
    + state.locks.hornBox.attempts + state.locks.rings.attempts;
  const minutes = state.elapsedMs / 60_000;
  const rows = [
    { label: 'Time', value: formatTime(state.elapsedMs), points: Math.max(0, 30 - Math.max(0, minutes - 3) * 3) },
    { label: 'Lock attempts', value: String(attempts), points: Math.max(0, 25 - Math.max(0, attempts - 3) * 2.5) },
    { label: 'Hints used', value: String(state.hintsShown), points: Math.max(0, 15 - state.hintsShown * 5) },
    { label: 'Tide remaining', value: `${Math.round(100 - state.tide)}%`, points: (100 - state.tide) * 0.15 },
    { label: 'Oil remaining', value: `${Math.round(state.oil)}%`, points: state.oil * 0.15 },
  ];
  let score = rows.reduce((sum, row) => sum + row.points, 0);
  const tideCapped = state.tide >= 100;
  if (tideCapped) score = Math.min(score, 69); // high tide caps the grade at B
  score = Math.round(score);
  const letter = score >= 85 ? 'S' : score >= 70 ? 'A' : score >= 55 ? 'B' : 'C';
  return { letter, score, rows, tideCapped };
}

export function formatTime(elapsedMs) {
  const secs = Math.floor(elapsedMs / 1000);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}
