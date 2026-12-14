import { CONFIG } from './config.js';
import { createState } from './state.js';
import { updateClock } from './clock.js';
import { updateKing, dropCoin } from './king.js';
import { useItem, updateItems } from './items.js';
import { updatePeople } from './people.js';
import { onNightfall, onDawn, updateCreatures } from './creatures.js';
import { updateCombat } from './combat.js';
import { updateSpirits, checkLoss } from './spirit.js';

// Advances the whole simulation. Long frame gaps are clamped and split into small sub-steps.
export function step(state, intent, dt) {
  if (state.outcome) return;
  const span = Math.min(Math.max(dt, 0), CONFIG.MAX_DT);
  const n = Math.max(1, Math.ceil(span / CONFIG.SUBSTEP - 1e-9));
  const h = span / n;
  for (let i = 0; i < n && !state.outcome; i++) {
    const before = state.events.length;
    updateClock(state, h);
    for (const e of state.events.slice(before)) {
      if (e.type === 'nightfall') onNightfall(state, e.night);
      else if (e.type === 'dawn') { onDawn(state); dawnIncome(state); }
    }
    updateKing(state, intent, h);
    if (i === 0) {
      if (intent.drop) dropCoin(state);
      if (intent.item) useItem(state);
    }
    updateItems(state, h);
    updatePeople(state, h);
    updateCreatures(state, h);
    updateCombat(state, h);
    updateSpirits(state, h);
    checkLoss(state);
  }
}

// A new day's offering: the hearth leaves coins for the king, more as it grows.
export function dawnIncome(state) {
  const h = state.buildings.find(b => b.type === 'hearth');
  const n = CONFIG.DAWN_COINS_PER_STAGE * h.stage;
  for (let i = 0; i < n; i++) state.groundCoins.push({ x: h.x - 6 + (12 * i) / Math.max(1, n - 1), value: 1, armed: true });
}

// The king falls back and recovers: a fresh town, with his purse and item cooldown carried over.
export function retreat(state) {
  const next = createState({ kingType: state.king.type, seed: state.seed + 1 });
  next.king.coins = state.king.coins;
  next.king.item.cd = state.king.item.cd;
  next.events.push({ type: 'recovered' });
  return next;
}
