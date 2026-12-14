import { CONFIG } from './config.js';

const { VIEW_W: VW, VIEW_H: VH } = CONFIG;
// On-screen touch buttons, in native pixels.
export const BUTTONS = Object.freeze({
  left: { x: 6, y: VH - 46, w: 40, h: 40 },
  right: { x: 50, y: VH - 46, w: 40, h: 40 },
  coin: { x: VW - 90, y: VH - 46, w: 40, h: 40 },
  item: { x: VW - 46, y: VH - 46, w: 40, h: 40 },
});

export function buttonAt(x, y) {
  for (const [name, b] of Object.entries(BUTTONS)) if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return name;
  return null;
}

export function intentFrom(keys, touches) {
  const l = keys.has('ArrowLeft') || keys.has('KeyA') || touches.left;
  const r = keys.has('ArrowRight') || keys.has('KeyD') || touches.right;
  return {
    move: (r ? 1 : 0) - (l ? 1 : 0),
    drop: keys.has('Space') || keys.has('KeyS') || keys.has('ArrowDown') || !!touches.coin,
    item: keys.has('KeyE') || keys.has('KeyW') || keys.has('ArrowUp') || !!touches.item,
  };
}

// Listens to keyboard and pointer (touch or mouse) input on the canvas.
export function attachInput(canvas) {
  const keys = new Set();
  const pointers = new Map();
  addEventListener('keydown', e => { keys.add(e.code); if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => { keys.clear(); pointers.clear(); });
  const toNative = e => {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * VW / r.width, (e.clientY - r.top) * VH / r.height];
  };
  const track = e => { const [x, y] = toNative(e); pointers.set(e.pointerId, buttonAt(x, y)); };
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture?.(e.pointerId); track(e); e.preventDefault(); });
  canvas.addEventListener('pointermove', e => { if (pointers.has(e.pointerId)) track(e); });
  for (const ev of ['pointerup', 'pointercancel']) canvas.addEventListener(ev, e => pointers.delete(e.pointerId));
  return {
    keys,
    touches() {
      const t = { left: false, right: false, coin: false, item: false };
      for (const b of pointers.values()) if (b) t[b] = true;
      return t;
    },
  };
}
