import { CONFIG } from './config.js';
import { isHopeLand } from './land.js';
import { loseSpirit } from './spirit.js';
import { advanceConstruction, repairBuilding } from './buildings.js';
import { giveTool } from './king.js';

const hearthX = s => s.buildings.find(b => b.type === 'hearth').x;

function nearestOf(list, x) {
  let best = null, bd = Infinity;
  for (const b of list) { const d = Math.abs(b.x - x); if (d < bd) { bd = d; best = b; } }
  return best;
}

// Which side a guard defends: the side with a living village; with both alive, guards alternate by id.
export function guardSide(state, p) {
  const h = hearthX(state);
  const alive = state.villages.filter(v => !v.destroyed);
  const left = alive.some(v => v.x < h), right = alive.some(v => v.x > h);
  if (left && right) return p.id % 2 === 0 ? -1 : 1;
  return right ? 1 : -1;
}

// The outermost built wall on a side, or null.
export function outerWall(state, side) {
  const h = hearthX(state);
  const walls = state.buildings.filter(b => b.type === 'wall' && b.built && Math.sign(b.x - h) === side);
  if (!walls.length) return null;
  return walls.reduce((a, b) => (Math.abs(b.x - h) > Math.abs(a.x - h) ? b : a));
}

// Inner bounds of the town at night: just inside the outermost walls (or the hope land edges).
export function innerBounds(state) {
  const l = outerWall(state, -1), r = outerWall(state, 1);
  return [l ? l.x + 6 : state.land.l, r ? r.x - 6 : state.land.r];
}

function guardPost(state, p) {
  const side = guardSide(state, p);
  const w = outerWall(state, side);
  const h = hearthX(state);
  const post = w ? w.x - side * 6 : h + side * 60;
  if (p.job === 'archer') {
    const tower = state.buildings.find(b => b.type === 'tower' && b.built && Math.abs(b.x - post) <= 30);
    if (tower) return tower.x;
  }
  return post;
}

function moveToward(p, goal, speed, dt) {
  const d = goal - p.x;
  const step = speed * dt;
  p.x = Math.abs(d) <= step ? goal : p.x + Math.sign(d) * step;
  if (d !== 0) p.dir = Math.sign(d);
}

export function updatePeople(state, dt) {
  const stall = state.buildings.find(b => b.type === 'stall' && b.built);
  while (stall && stall.tools && stall.tools.length && giveTool(state, stall.tools[0], stall.x)) stall.tools.shift();

  const night = state.clock.phase === 'night';
  const h = hearthX(state);
  const [inL, inR] = innerBounds(state);

  for (const p of state.people) {
    if (p.fleeT > 0) {
      p.fleeT = Math.max(0, p.fleeT - dt);
      moveToward(p, h, CONFIG.PERSON_SPEED * 1.5, dt);
      loseSpirit(state, p, CONFIG.LOSS_CHASED_PER_S * dt);
      continue;
    }
    if (p.despaired) { p.task = null; continue; }
    if (p.assaulting) continue;

    let goal = h + ((p.id % 5) - 2) * 8;
    p.task = null;
    if (p.job === 'wanderer') goal = p.homeX;
    else if (p.job === 'builder') {
      const jobs = state.buildings.filter(b => isHopeLand(state, b.x) && (b.queued || (b.built && b.hp < b.maxHp)));
      const b = nearestOf(jobs, p.x);
      if (b) {
        goal = b.x;
        if (Math.abs(p.x - b.x) <= 6) {
          p.task = 'building';
          if (b.queued) advanceConstruction(b, 1, dt); else repairBuilding(b, dt);
        }
      }
    } else if (p.job === 'farmer') {
      const f = nearestOf(state.buildings.filter(b => b.type === 'farm' && b.built), p.x);
      if (f) {
        goal = f.x;
        if (Math.abs(p.x - f.x) <= 6 && !night) {
          p.task = 'farming';
          f.growT += dt;
          if (f.growT >= CONFIG.FARM_COIN_EVERY) { f.growT -= CONFIG.FARM_COIN_EVERY; state.groundCoins.push({ x: f.x, value: 1, armed: true }); }
        }
      }
    } else if (p.job === 'cheerer') {
      const st = state.buildings.find(b => b.type === 'stage' && b.built);
      if (st) { goal = st.x; if (Math.abs(p.x - st.x) <= 6) p.task = 'playing'; }
    } else if (p.job === 'archer' || p.job === 'knight') {
      goal = guardPost(state, p);
    }
    if (night && p.job !== 'wanderer') goal = Math.max(inL, Math.min(inR, goal));
    moveToward(p, goal, CONFIG.PERSON_SPEED, dt);
  }
}
