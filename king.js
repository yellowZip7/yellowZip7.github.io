import { CONFIG } from './config.js';
import { isHopeLand } from './land.js';
import { costOf, canUpgrade } from './buildings.js';

export const TOOL_ORDER = Object.freeze(['builder', 'archer', 'farmer', 'cheerer', 'knight']);

export function updateKing(state, intent, dt) {
  const k = state.king;
  if (intent.move) {
    k.dir = intent.move;
    k.x = Math.max(0, Math.min(CONFIG.WORLD_W, k.x + intent.move * CONFIG.KING_SPEED * dt));
  }
  const kept = [];
  for (const c of state.groundCoins) {
    const near = Math.abs(c.x - k.x) <= CONFIG.PICKUP_R;
    if (!c.armed && !near) c.armed = true;
    if (c.armed && near) k.coins += c.value;
    else kept.push(c);
  }
  state.groundCoins = kept;
}

function nearest(list, x) {
  let best = null, bd = Infinity;
  for (const o of list) {
    const d = Math.abs(o.x - x);
    if (d <= CONFIG.INTERACT_R && d < bd) { best = o; bd = d; }
  }
  return best;
}

export function toolCost(job) {
  return job === 'knight' ? CONFIG.COST.toolKnight : CONFIG.COST.tool;
}

// Hands a tool to the nearest idle villager; returns false if nobody can take it.
export function giveTool(state, job, x) {
  const idle = state.people.filter(p => p.job === 'villager' && !p.despaired);
  if (!idle.length) return false;
  idle.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x));
  idle[0].job = job; idle[0].task = null;
  return true;
}

export function dropCoin(state) {
  const k = state.king;
  if (k.coins <= 0) return 'none';

  const w = nearest(state.people.filter(p => p.job === 'wanderer'), k.x);
  if (w) { k.coins -= CONFIG.COST.recruit; w.job = 'villager'; w.task = null; return 'recruited'; }

  const sites = state.buildings.filter(b => canUpgrade(b) && !((b.type === 'stall' || b.type === 'banner') && b.built));
  const site = nearest(sites, k.x);
  if (site) {
    if (!isHopeLand(state, site.x)) { state.events.push({ type: 'refused', x: site.x }); return 'none'; }
    k.coins -= 1; site.paid += 1;
    if (site.paid >= costOf(site.type, site.stage + 1)) { site.paid = 0; site.queued = true; }
    return 'paid';
  }

  const stall = nearest(state.buildings.filter(b => b.type === 'stall' && b.built), k.x);
  if (stall) {
    stall.tools = stall.tools || [];
    stall.next = stall.next || 0;
    const job = TOOL_ORDER[stall.next % TOOL_ORDER.length];
    k.coins -= 1; stall.paid += 1;
    if (stall.paid < toolCost(job)) return 'paid';
    stall.paid = 0; stall.next += 1;
    if (!giveTool(state, job, stall.x)) stall.tools.push(job);
    return 'bought';
  }

  const banner = nearest(state.buildings.filter(b => b.type === 'banner' && b.built), k.x);
  if (banner) {
    k.coins -= 1; banner.paid += 1;
    if (banner.paid >= CONFIG.COST.assault) {
      banner.paid = 0; state.assaultFunded = true; state.events.push({ type: 'assaultFunded' });
    }
    return 'paid';
  }

  k.coins -= 1;
  state.groundCoins.push({ x: k.x, value: 1, armed: false });
  return 'ground';
}
