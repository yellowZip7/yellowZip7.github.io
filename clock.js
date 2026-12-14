import { CONFIG } from './config.js';

// Advances the day/night cycle and announces each change of phase.
export function updateClock(state, dt) {
  const c = state.clock;
  c.phaseT += dt;
  state.t += dt;
  const len = c.phase === 'day' ? CONFIG.DAY_S : CONFIG.NIGHT_S;
  if (c.phaseT < len) return;
  c.phaseT -= len;
  if (c.phase === 'day') {
    c.phase = 'night';
    state.events.push({ type: 'nightfall', night: c.day });
  } else {
    c.phase = 'day';
    c.day += 1;
    state.events.push({ type: 'dawn', day: c.day });
  }
}
