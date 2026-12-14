import { CONFIG } from './config.js';
import { createState } from './state.js';
import { step, retreat } from './step.js';
import { loadAtlas } from './sprites.js';
import { createRenderer } from './renderer.js';
import { drawHud } from './hud.js';
import { attachInput, intentFrom, BUTTONS } from './input.js';
import { installStyles, kingSelect, message } from './screens.js';

const params = new URLSearchParams(location.search);
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

// Whole-number scaling in device pixels, so pixel art stays crisp on high-density phone screens.
function fit() {
  const dpr = window.devicePixelRatio || 1;
  const scale = Math.max(1, Math.floor(Math.min(innerWidth * dpr / CONFIG.VIEW_W, innerHeight * dpr / CONFIG.VIEW_H)));
  const w = CONFIG.VIEW_W * scale / dpr, h = CONFIG.VIEW_H * scale / dpr;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${(innerWidth - w) / 2}px`;
  canvas.style.top = `${(innerHeight - h) / 2}px`;
}
addEventListener('resize', fit); fit();
installStyles();

const atlas = await loadAtlas();
const renderer = createRenderer();
const input = attachInput(canvas);
window.__buttons = BUTTONS;

let state = null;
let paused = true;
let prev = { drop: false, item: false };

function start(kingType) {
  state = createState({ kingType, seed: Number(params.get('seed') || Date.now() % 100000) });
  if (params.has('kx')) state.king.x = Number(params.get('kx'));
  paused = false;
}

const auto = params.get('auto') === '1';
if (params.get('king')) start(params.get('king'));
else kingSelect(atlas, start);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.25, (now - last) / 1000); last = now;
  if (state) {
    const raw = auto ? { move: 0, drop: false, item: false } : intentFrom(input.keys, input.touches());
    const intent = { move: raw.move, drop: raw.drop && !prev.drop, item: raw.item && !prev.item };
    prev = raw;
    const portrait = matchMedia('(orientation: portrait)').matches;
    if (!paused && !portrait) step(state, intent, dt);
    const events = state.events.splice(0);
    renderer.addEvents(events, state);
    for (const e of events) {
      if (e.type === 'retreat') {
        paused = true;
        message('Your people lost hope', 'You retreat to recover, and return with what you carried.', 'Continue', () => { state = retreat(state); paused = false; });
      } else if (e.type === 'cleared') {
        paused = true;
        message('The town is free of despair', 'Every creature village has fallen, and hope has spread across the land.', 'Play again', () => { state = null; kingSelect(atlas, start); });
      }
    }
    if (state) {
      const cam = renderer.camera(state);
      renderer.render(ctx, atlas, state, cam, paused || portrait ? 0 : dt);
      drawHud(ctx, atlas, state);
      window.__state = state; window.__cam = cam;
    }
  }
  requestAnimationFrame(frame);
}
window.__ready = true;
requestAnimationFrame(frame);
