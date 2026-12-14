import { CONFIG } from './config.js';

// Everyone recruited into the town. Wanderers don't count toward winning or losing.
export function townsfolk(state) {
  return state.people.filter(p => p.job !== 'wanderer');
}

export function homeResist(state) {
  const homes = state.buildings.filter(b => b.type === 'home' && b.built).length;
  return Math.min(CONFIG.HOME_RESIST * homes, CONFIG.HOME_RESIST_CAP);
}

function settle(p) {
  p.spirit = Math.max(0, Math.min(100, p.spirit));
  if (!p.despaired && p.spirit <= CONFIG.DESPAIR_AT) p.despaired = true;
  else if (p.despaired && p.spirit >= CONFIG.RECOVER_AT) p.despaired = false;
}

export function loseSpirit(state, p, amount) {
  p.spirit -= amount * (1 - homeResist(state));
  settle(p);
}

export function gainSpirit(state, p, amount) {
  p.spirit += amount;
  settle(p);
}

export function updateSpirits(state, dt) {
  const folk = townsfolk(state);
  const down = folk.filter(p => p.despaired).length;
  const up = folk.length - down;
  if (up > down) {
    for (const p of folk) if (p.despaired) gainSpirit(state, p, CONFIG.CONTAGION_UP * dt);
  } else {
    for (const p of folk) if (!p.despaired) loseSpirit(state, p, CONFIG.CONTAGION_DOWN * dt);
  }
  if (state.clock.phase === 'day') {
    for (const p of folk) {
      if (!p.despaired && p.spirit < CONFIG.SPIRIT_START) p.spirit = Math.min(CONFIG.SPIRIT_START, p.spirit + CONFIG.REST_RATE * dt);
    }
  }
  for (const p of state.people) {
    if (p.despaired && Math.abs(p.x - state.king.x) <= CONFIG.KING_AURA_R) gainSpirit(state, p, CONFIG.KING_AURA_RATE * dt);
  }
  const stageBuilt = state.buildings.some(b => b.type === 'stage' && b.built);
  if (stageBuilt) {
    for (const c of folk) {
      if (c.job !== 'cheerer' || c.task !== 'playing' || c.despaired) continue;
      for (const p of state.people) {
        if (Math.abs(p.x - c.x) <= CONFIG.CHEER_R) gainSpirit(state, p, CONFIG.CHEER_RATE * dt);
      }
    }
  }
}

export function checkLoss(state) {
  if (state.outcome) return;
  const folk = townsfolk(state);
  if (folk.length > 0 && folk.every(p => p.despaired)) {
    state.outcome = 'retreat';
    state.events.push({ type: 'retreat' });
  }
}
