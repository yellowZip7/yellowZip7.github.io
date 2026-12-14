// Every tunable number lives here, so the feel can be adjusted in one place.
function deepFreeze(o) {
  Object.values(o).forEach(v => { if (v && typeof v === 'object') deepFreeze(v); });
  return Object.freeze(o);
}

export const CONFIG = deepFreeze({
  VIEW_W: 384, VIEW_H: 216, GROUND_Y: 170, WORLD_W: 2400,
  DAY_S: 120, NIGHT_S: 60,
  KING_SPEED: 60, KING_AURA_R: 40, KING_AURA_RATE: 2, START_COINS: 16, PICKUP_R: 8, INTERACT_R: 16,
  SPIRIT_START: 80, DESPAIR_AT: 25, RECOVER_AT: 50,
  CONTAGION_UP: 4, CONTAGION_DOWN: 1.5, REST_RATE: 1, HOME_RESIST: 0.10, HOME_RESIST_CAP: 0.5,
  CHEER_R: 100, CHEER_RATE: 3,
  LOSS_JUMPSCARE: 35, LOSS_SLAM: 40, LOSS_CHASED_PER_S: 4, LOSS_BLDG_DAMAGED: 0.5,
  LOSS_BLDG_DESTROYED: 8, LOSS_BREACH: 8, LOSS_DAMAGE_R: 80,
  COST: { recruit: 1, tool: 2, toolKnight: 4, hearth: [6, 10], wall: [2, 4, 8], tower: 5, home: 4, farm: 3, stage: 5, stall: 4, banner: 4, assault: 6 },
  WALL_HP: [30, 60, 120], BLDG_HP: 20, BUILD_RATE: 0.25, REPAIR_RATE: 2,
  FARM_COIN_EVERY: 12, FERTILIZE_COINS: 3, DAWN_COINS_PER_STAGE: 3,
  FEAR: { hp: 3, speed: 40, wallDps: 0.5 },
  SLUDGE: { hp: 6, speed: 12, wallDps: 1, slamR: 14, slamCd: 3 },
  VILLAGE_HP: 30,
  SPAWN: { fear: n => 1 + n, sludge: n => Math.floor(n / 2) },
  ARCHER: { range: 120, towerBonus: 40, dmg: 1, cd: 1.5 },
  KNIGHT: { range: 12, dmg: 1, cd: 1, speed: 30 },
  PERSON_SPEED: 24,
  ITEMS: {
    spear: { cd: 30, buff: 10, buffMul: 1.5, rainR: 90, rainDmg: 2 },
    grimoire: { cd: 25, dur: 8, r: 70, heal: 12, repair: 5 },
    fertilizer: { cd: 20 },
    glove: { cd: 30, dur: 15, coinMul: 2 },
  },
  MAX_DT: 0.1, SUBSTEP: 1 / 60,
});
