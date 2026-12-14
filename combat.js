import { CONFIG } from './config.js';
import { hitCreature } from './creatures.js';
import { expandLandTo } from './land.js';

const bannerX = s => (s.buildings.find(b => b.type === 'banner') || s.buildings[0]).x;

export function startAssault(state) {
  const alive = state.villages.filter(v => !v.destroyed);
  if (!alive.length) return;
  const bx = bannerX(state);
  alive.sort((a, b) => Math.abs(a.x - bx) - Math.abs(b.x - bx));
  state.assault = { villageId: alive[0].id, t: 0 };
  state.events.push({ type: 'assault', villageId: alive[0].id });
}

function onTower(state, p) {
  return state.buildings.some(b => b.type === 'tower' && b.built && Math.abs(b.x - p.x) <= 2);
}

function shoot(state, p, stats, range, dt, mul, kind) {
  p.atkCd = Math.max(0, (p.atkCd || 0) - dt);
  if (p.atkCd > 0) return;
  let target = null, bd = Infinity;
  for (const c of state.creatures) {
    const d = Math.abs(c.x - p.x);
    if (d <= range && d < bd && c.state !== 'retreat') { bd = d; target = c; }
  }
  if (!target) return;
  state.events.push({ type: kind, from: p.x, to: target.x });
  hitCreature(state, target, stats.dmg * mul);
  p.atkCd = stats.cd / mul;
}

function endAssault(state) {
  state.assault = null;
  for (const p of state.people) p.assaulting = false;
}

function runAssault(state, dt) {
  const v = state.villages.find(v => v.id === state.assault.villageId);
  if (!v || v.destroyed) { endAssault(state); return; }
  const day = state.clock.phase === 'day';
  for (const p of state.people) {
    const fighter = (p.job === 'knight' || p.job === 'archer') && !p.despaired;
    p.assaulting = fighter && day;
    if (!p.assaulting) continue;
    const reach = p.job === 'knight' ? 8 : 60;
    const d = v.x - p.x;
    if (Math.abs(d) > reach) {
      const sp = (p.job === 'knight' ? CONFIG.KNIGHT.speed : CONFIG.PERSON_SPEED) * dt;
      p.x += Math.sign(d) * Math.min(sp, Math.abs(d) - reach);
      p.dir = Math.sign(d);
    } else {
      const dps = p.job === 'knight' ? CONFIG.KNIGHT.dmg / CONFIG.KNIGHT.cd : CONFIG.KNIGHT.dmg / CONFIG.KNIGHT.cd / 2;
      v.hp -= dps * dt;
    }
  }
  if (v.hp <= 0) {
    v.destroyed = true; v.hp = 0;
    expandLandTo(state, v.x);
    state.events.push({ type: 'villageDown', kind: v.kind, x: v.x });
    endAssault(state);
    if (state.villages.every(o => o.destroyed) && state.outcome !== 'cleared') {
      state.outcome = 'cleared';
      state.events.push({ type: 'cleared' });
    }
  }
}

export function updateCombat(state, dt) {
  if (state.assaultFunded) { state.assaultFunded = false; startAssault(state); }
  if (state.assault) runAssault(state, dt);
  const mul = state.buffs.spearT > 0 ? CONFIG.ITEMS.spear.buffMul : 1;
  for (const p of state.people) {
    if (p.despaired || p.fleeT > 0 || p.assaulting) continue;
    if (p.job === 'archer') {
      const range = CONFIG.ARCHER.range + (onTower(state, p) ? CONFIG.ARCHER.towerBonus : 0);
      shoot(state, p, CONFIG.ARCHER, range, dt, mul, 'arrow');
    } else if (p.job === 'knight') {
      shoot(state, p, CONFIG.KNIGHT, CONFIG.KNIGHT.range, dt, mul, 'strike');
    }
  }
}
