import { CONFIG } from './config.js';
import { newId } from './state.js';
import { loseSpirit } from './spirit.js';
import { damageBuilding } from './buildings.js';

const STATS = { fear: CONFIG.FEAR, sludge: CONFIG.SLUDGE };
const hearthX = s => s.buildings.find(b => b.type === 'hearth').x;

export function spawnCreature(state, kind, x) {
  const c = { id: newId(state), kind, x, hp: STATS[kind].hp, dir: Math.sign(hearthX(state) - x) || 1,
    state: 'raid', targetId: null, cd: 0, home: x, actT: 0 };
  state.creatures.push(c);
  return c;
}

export function onNightfall(state, night) {
  for (const v of state.villages) {
    if (v.destroyed) continue;
    const n = CONFIG.SPAWN[v.kind](night);
    for (let i = 0; i < n; i++) spawnCreature(state, v.kind, v.x + (state.rng() * 30 - 15));
  }
}

export function onDawn(state) {
  for (const c of state.creatures) c.state = 'retreat';
}

// The nearest built wall between the creature and the town centre, ahead of it.
function wallAhead(state, c) {
  const h = hearthX(state);
  let best = null;
  for (const b of state.buildings) {
    if (b.type !== 'wall' || !b.built) continue;
    if ((b.x - c.x) * c.dir < -1 || (b.x - h) * c.dir > 0) continue;
    if (!best || Math.abs(b.x - c.x) < Math.abs(best.x - c.x)) best = b;
  }
  return best;
}

// Moves toward the town; stops at a wall and claws at it instead.
function advance(state, c, speed, dt) {
  c.dir = Math.sign(hearthX(state) - c.x) || c.dir;
  const w = wallAhead(state, c);
  const stopAt = w ? w.x - c.dir * 3 : null;
  if (w && Math.abs(c.x - stopAt) <= 0.5) {
    c.state = 'attackWall';
    damageBuilding(state, w, STATS[c.kind].wallDps * dt);
    return;
  }
  let nx = c.x + c.dir * speed * dt;
  if (stopAt !== null && (nx - stopAt) * c.dir > 0) nx = stopAt;
  c.x = nx;
  if (c.state === 'attackWall') c.state = 'raid';
}

function nearestPerson(state, x, r, filter = () => true) {
  let best = null, bd = Infinity;
  for (const p of state.people) {
    const d = Math.abs(p.x - x);
    if (d <= r && d < bd && filter(p)) { bd = d; best = p; }
  }
  return best;
}

export function updateCreatures(state, dt) {
  const gone = new Set();
  for (const c of state.creatures) {
    c.cd = Math.max(0, c.cd - dt);
    c.actT = Math.max(0, c.actT - dt);
    const st = STATS[c.kind];
    if (c.state === 'retreat') {
      const d = c.home - c.x;
      c.dir = Math.sign(d) || c.dir;
      if (Math.abs(d) <= st.speed * dt + 1) gone.add(c.id);
      else c.x += c.dir * st.speed * dt;
      continue;
    }
    if (c.kind === 'fear') {
      if (c.state === 'chase') {
        const t = state.people.find(p => p.id === c.targetId);
        if (!t || t.fleeT <= 0) { c.state = 'raid'; c.targetId = null; }
        else {
          c.dir = Math.sign(t.x - c.x) || c.dir;
          const w = wallAhead(state, c);
          const nx = c.x + c.dir * st.speed * dt;
          if (!w || (w.x - c.dir * 3 - nx) * c.dir >= 0) c.x = nx;
          continue;
        }
      }
      const victim = nearestPerson(state, c.x, 6, p => p.fleeT <= 0);
      if (victim) {
        loseSpirit(state, victim, CONFIG.LOSS_JUMPSCARE);
        victim.fleeT = 4;
        c.state = 'chase'; c.targetId = victim.id; c.actT = 0.5;
        state.events.push({ type: 'jumpscare', x: c.x, id: c.id });
        continue;
      }
      advance(state, c, st.speed, dt);
    } else {
      const reachable = p => !p.despaired && !state.buildings.some(w => w.type === 'wall' && w.built
        && Math.min(c.x, p.x) < w.x && w.x < Math.max(c.x, p.x));
      const victim = nearestPerson(state, c.x, st.slamR, reachable);
      if (victim) {
        if (c.cd <= 0) {
          loseSpirit(state, victim, CONFIG.LOSS_SLAM);
          victim.sludgedT = 2;
          c.cd = st.slamCd; c.actT = 0.4;
          state.events.push({ type: 'slam', x: victim.x, id: c.id });
        }
        continue;
      }
      advance(state, c, st.speed, dt);
    }
  }
  if (gone.size) state.creatures = state.creatures.filter(c => !gone.has(c.id));
}

export function hitCreature(state, c, dmg) {
  c.hp -= dmg;
  if (c.hp > 0) return;
  state.creatures = state.creatures.filter(o => o !== c);
  const n = state.buffs.gloveT > 0 ? CONFIG.ITEMS.glove.coinMul : 1;
  for (let i = 0; i < n; i++) state.groundCoins.push({ x: c.x + i * 4, value: 1, armed: true });
  state.events.push({ type: 'creatureDown', x: c.x, kind: c.kind });
}
