// hotspots.js — every interactable object in the room as a data record: id, screen
// polygon, the lock it belongs to (if any), its actions, and its resting state.

function rect(x, y, w, h) {
  return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
}

export const HOTSPOTS = [
  { id: 'tideChart', name: 'Tide chart', polygon: rect(58, 92, 180, 208), actions: ['examine'], state: 'closed' },
  { id: 'barometer', name: 'Barometer', polygon: rect(262, 96, 76, 96), actions: ['examine'], state: 'closed' },
  { id: 'sketch', name: 'Framed sketch', polygon: rect(812, 216, 98, 80), actions: ['examine'], state: 'closed' },
  { id: 'window', name: 'Storm window', polygon: rect(386, 88, 154, 252), actions: ['examine', 'wipe'], state: 'closed' },
  { id: 'lamp', name: 'Oil lamp', polygon: rect(548, 64, 84, 128), actions: ['examine'], state: 'open' },
  { id: 'chain', name: 'Hatch chain', polygon: rect(748, 92, 44, 330), lockId: 'rings', actions: ['use'], state: 'locked' },
  { id: 'clock', name: 'Wall clock', polygon: rect(812, 104, 84, 104), actions: ['examine'], state: 'closed' },
  { id: 'scheduleCard', name: 'Schedule card', polygon: rect(820, 300, 104, 140), actions: ['examine'], state: 'closed' },
  { id: 'hornBox', name: 'Fog-horn box', polygon: rect(936, 150, 200, 490), lockId: 'hornBox', actions: ['examine', 'use', 'open'], state: 'locked' },
  { id: 'door', name: 'Jammed door', polygon: rect(1192, 110, 80, 530), actions: ['examine'], state: 'locked' },
  // after the door record so the small key wins hit-testing on the door face
  { id: 'rustyKey', name: 'Rusty key', polygon: rect(1206, 202, 60, 76), actions: ['take'], state: 'closed' },
  { id: 'logbook', name: 'Logbook', polygon: rect(96, 340, 186, 66), actions: ['examine'], state: 'open' },
  { id: 'drawer', name: 'Desk drawer', polygon: rect(64, 462, 252, 128), lockId: 'drawer', actions: ['examine', 'open'], state: 'locked' },
  { id: 'rings', name: 'Hatch ring dial', polygon: rect(500, 408, 280, 232), lockId: 'rings', actions: ['examine', 'use'], state: 'locked' },
  { id: 'cat', name: 'Moth the cat', polygon: rect(390, 522, 108, 104), actions: ['examine'], state: 'open' },
  { id: 'oilCan', name: 'Oil can', polygon: rect(826, 478, 76, 80), actions: ['take', 'use'], state: 'closed' },
  { id: 'mirror', name: 'Brass mirror', polygon: rect(664, 164, 74, 104), actions: ['examine', 'use'], state: 'closed' },
  { id: 'valve', name: 'Pressure valve', polygon: rect(812, 562, 104, 80), actions: ['use'], state: 'closed' },
  { id: 'lensTray', name: 'Lens tray', polygon: rect(400, 414, 132, 82), actions: ['use'], state: 'closed' },
  { id: 'breakers', name: 'Breaker switches', polygon: rect(254, 200, 108, 104), actions: ['use'], state: 'closed' },
];

export function hotspotById(id) {
  return HOTSPOTS.find((h) => h.id === id) || null;
}

export function boundsOf(hotspot) {
  const xs = hotspot.polygon.map((p) => p[0]);
  const ys = hotspot.polygon.map((p) => p[1]);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

// Screen-space hit test; later records win, so small objects sit on top of big ones.
export function hotspotAt(x, y) {
  for (let i = HOTSPOTS.length - 1; i >= 0; i--) {
    const b = boundsOf(HOTSPOTS[i]);
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return HOTSPOTS[i];
  }
  return null;
}
