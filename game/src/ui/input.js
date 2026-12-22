// input.js — mouse and keyboard, routed by mode. Converts window coordinates to the
// 1280x720 logical room, so the game scales with letterboxing on any window size.

import { ROOM_WIDTH, ROOM_HEIGHT } from '../core/state.js';

export function fitCanvas(canvas) {
  const scale = Math.min(window.innerWidth / ROOM_WIDTH, window.innerHeight / ROOM_HEIGHT);
  canvas.style.width = `${Math.floor(ROOM_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(ROOM_HEIGHT * scale)}px`;
  return scale;
}

export function toRoomCoords(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * ROOM_WIDTH,
    y: ((clientY - rect.top) / rect.height) * ROOM_HEIGHT,
  };
}

// handlers: { onPointer(x, y), onHover(x, y), onKey(key, event) }
export function attachInput(canvas, handlers) {
  canvas.addEventListener('pointerdown', (event) => {
    canvas.focus();
    const { x, y } = toRoomCoords(canvas, event.clientX, event.clientY);
    handlers.onPointer(x, y);
  });
  canvas.addEventListener('pointermove', (event) => {
    const { x, y } = toRoomCoords(canvas, event.clientX, event.clientY);
    handlers.onHover(x, y);
    if (handlers.onPointerMove) handlers.onPointerMove(x, y);
  });
  canvas.addEventListener('pointerup', (event) => {
    const { x, y } = toRoomCoords(canvas, event.clientX, event.clientY);
    if (handlers.onPointerUp) handlers.onPointerUp(x, y);
  });
  canvas.addEventListener('keydown', (event) => {
    if (['Tab', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
    }
    handlers.onKey(event.key, event);
  });
  canvas.addEventListener('keyup', (event) => {
    if (handlers.onKeyUp) handlers.onKeyUp(event.key, event);
  });
  window.addEventListener('resize', () => fitCanvas(canvas));
}
