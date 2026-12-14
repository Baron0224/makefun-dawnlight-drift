// Keyboard and mouse, translated into the one input snapshot the world reads each step:
// an aim angle, whether the main button is held, whether it was just pressed, and at most
// one named action (spot, time, shop, buy, sell...). Mouse clicks in the shop are matched
// against the same layout rectangles hud.js draws, so buttons are where they look.

import { FIELD, ROD_TIP } from './config.js';
import { shopLayout } from './hud.js';

export function createInput(canvas, renderer, getState) {
  const keys = new Set();
  let mouseHeld = false;
  let pressedEdge = false;
  let mouseAngle = null;
  let pendingAction = null;

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const { scale, ox, oy } = renderer.viewTransform();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    return { x: (px - ox) / scale, y: (py - oy) / scale };
  }

  function angleFromMouse(event) {
    const p = toLogical(event);
    const dx = Math.max(30, p.x - ROD_TIP.x);
    const dy = ROD_TIP.y - p.y;
    return (Math.atan2(dy, dx) * 180) / Math.PI;
  }

  canvas.addEventListener('mousemove', (event) => {
    mouseAngle = angleFromMouse(event);
  });

  canvas.addEventListener('mousedown', (event) => {
    const state = getState();
    if (state.phase === 'shop') {
      const p = toLogical(event);
      for (const region of shopLayout(state)) {
        if (p.x >= region.x && p.x <= region.x + region.w && p.y >= region.y && p.y <= region.y + region.h) {
          pendingAction = region.action;
          return;
        }
      }
      return;
    }
    mouseHeld = true;
    pressedEdge = true;
    mouseAngle = angleFromMouse(event);
  });

  window.addEventListener('mouseup', () => {
    mouseHeld = false;
  });

  const KEY_ACTIONS = {
    Digit1: 'spot0',
    Digit2: 'spot1',
    Digit3: 'spot2',
    Digit4: 'spot3',
    KeyT: 'time',
    KeyW: 'weather',
    KeyS: 'shop',
    Escape: 'close',
    Enter: 'confirm',
    KeyE: 'sell',
    KeyR: 'buy-rod',
    KeyL: 'buy-line',
    KeyF: 'buy-lure',
  };

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') {
      pressedEdge = true;
      event.preventDefault();
    }
    const action = KEY_ACTIONS[event.code];
    if (action) pendingAction = action;
    if (event.code === 'ArrowUp' || event.code === 'ArrowDown') event.preventDefault();
  });

  window.addEventListener('keyup', (event) => {
    keys.delete(event.code);
  });

  /** The snapshot for one simulation step; pressed and action are consumed by reading. */
  function read() {
    const snapshot = {
      angle: mouseAngle,
      angleDelta: (keys.has('ArrowUp') ? 1 : 0) - (keys.has('ArrowDown') ? 1 : 0),
      held: mouseHeld || keys.has('Space'),
      pressed: pressedEdge,
      action: pendingAction,
    };
    pressedEdge = false;
    pendingAction = null;
    return snapshot;
  }

  return { read };
}
