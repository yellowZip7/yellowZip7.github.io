import { CONFIG } from './config.js';
import { costOf, MAX_STAGE } from './buildings.js';
import { TOOL_ORDER, toolCost } from './king.js';

// What a building shows above it: coins paid toward its next purchase, and whether it waits for builders.
export function pipsFor(b, state) {
  if (b.type === 'stall' && b.built) {
    const next = TOOL_ORDER[(b.next || 0) % TOOL_ORDER.length];
    return { filled: b.paid, total: toolCost(next), queued: false, waiting: (b.tools || []).length, next };
  }
  if (b.type === 'banner' && b.built) {
    return { filled: b.paid, total: CONFIG.COST.assault, queued: !!(state.assault || state.assaultFunded) };
  }
  if (b.queued) return { filled: costOf(b.type, b.stage + 1), total: costOf(b.type, b.stage + 1), queued: true };
  if (b.stage >= MAX_STAGE[b.type]) return null;
  return { filled: b.paid, total: costOf(b.type, b.stage + 1), queued: false };
}
