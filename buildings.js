import { CONFIG } from './config.js';
import { loseSpirit as lose, townsfolk as folk } from './spirit.js';

// How many stages each building has, and what the next one costs.
export const MAX_STAGE = Object.freeze({ hearth: 3, wall: 3, tower: 1, home: 1, stall: 1, farm: 1, stage: 1, banner: 1 });

export function costOf(type, stage) {
  const c = CONFIG.COST[type];
  if (Array.isArray(c)) return c[stage - (type === 'hearth' ? 2 : 1)];
  return c;
}

export function canUpgrade(b) {
  return !b.queued && b.stage < MAX_STAGE[b.type];
}

export function hpFor(type, stage) {
  return type === 'wall' ? CONFIG.WALL_HP[stage - 1] : CONFIG.BLDG_HP;
}

// Builders push construction along; returns true the moment a stage completes.
export function advanceConstruction(b, builders, dt) {
  if (!b.queued || builders <= 0) return false;
  b.progress += CONFIG.BUILD_RATE * builders * dt;
  if (b.progress < 1 - 1e-9) return false;
  b.progress = 0; b.queued = false;
  b.stage += 1; b.built = true;
  b.maxHp = b.hp = hpFor(b.type, b.stage);
  return true;
}

export function damageBuilding(state, b, amount) {
  b.hp -= amount;
  for (const p of folk(state)) if (Math.abs(p.x - b.x) <= CONFIG.LOSS_DAMAGE_R) lose(state, p, CONFIG.LOSS_BLDG_DAMAGED * amount);
  if (b.hp > 0) return;
  b.stage -= 1;
  if (b.stage <= 0) { b.stage = 0; b.built = false; b.hp = b.maxHp = 0; }
  else { b.maxHp = b.hp = hpFor(b.type, b.stage); }
  state.events.push({ type: 'destroyed', x: b.x, kind: b.type });
  for (const p of folk(state)) lose(state, p, CONFIG.LOSS_BLDG_DESTROYED);
  if (b.type === 'wall') {
    state.events.push({ type: 'breach', x: b.x });
    for (const p of folk(state)) lose(state, p, CONFIG.LOSS_BREACH);
  }
}

export function repairBuilding(b, dt) {
  b.hp = Math.min(b.maxHp, b.hp + CONFIG.REPAIR_RATE * dt);
}

export function wallsBetween(state, x0, x1) {
  const lo = Math.min(x0, x1), hi = Math.max(x0, x1);
  return state.buildings.filter(b => b.type === 'wall' && b.built && b.x >= lo && b.x <= hi);
}
