import { CONFIG } from './config.js';
import { hitCreature } from './creatures.js';
import { gainSpirit } from './spirit.js';

const I = CONFIG.ITEMS;

// Uses the king's divine item. Returns false (and spends nothing) if it can't be used.
export function useItem(state) {
  const k = state.king, item = k.item;
  if (item.cd > 0) return false;
  if (item.id === 'spear') {
    for (const c of [...state.creatures]) if (Math.abs(c.x - k.x) <= I.spear.rainR) hitCreature(state, c, I.spear.rainDmg);
    state.buffs.spearT = I.spear.buff;
  } else if (item.id === 'grimoire') {
    item.activeT = I.grimoire.dur; item.x = k.x;
  } else if (item.id === 'fertilizer') {
    const farm = state.buildings.find(b => b.type === 'farm' && b.built && Math.abs(b.x - k.x) <= CONFIG.INTERACT_R * 2);
    if (!farm) return false;
    for (let i = 0; i < CONFIG.FERTILIZE_COINS; i++) state.groundCoins.push({ x: farm.x + (i - 1) * 4, value: 1, armed: true });
    farm.growT = 0;
  } else if (item.id === 'glove') {
    state.buffs.gloveT = I.glove.dur;
  }
  item.cd = I[item.id].cd;
  state.events.push({ type: 'item', id: item.id, x: k.x });
  return true;
}

export function updateItems(state, dt) {
  const item = state.king.item;
  item.cd = Math.max(0, item.cd - dt);
  state.buffs.spearT = Math.max(0, state.buffs.spearT - dt);
  state.buffs.gloveT = Math.max(0, state.buffs.gloveT - dt);
  if (item.activeT > 0) {
    const t = Math.min(dt, item.activeT);
    item.activeT = Math.max(0, item.activeT - dt);
    for (const p of state.people) if (Math.abs(p.x - item.x) <= I.grimoire.r) gainSpirit(state, p, I.grimoire.heal * t);
    for (const b of state.buildings) {
      if (b.built && b.hp < b.maxHp && Math.abs(b.x - item.x) <= I.grimoire.r) b.hp = Math.min(b.maxHp, b.hp + I.grimoire.repair * t);
    }
  }
}
