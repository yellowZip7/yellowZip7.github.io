import { CONFIG } from './config.js';
import { makeRng } from './rng.js';
import { TOWN1 } from './town.js';

export const ITEM_FOR = Object.freeze({ warrior: 'spear', healer: 'grimoire', farmer: 'fertilizer', economist: 'glove' });

export function createState({ kingType, seed = 1, town = TOWN1 }) {
  if (!ITEM_FOR[kingType]) throw new Error(`Unknown king type: ${kingType}`);
  const rng = makeRng(seed);
  let nextId = 1;
  const id = () => nextId++;

  const people = [];
  for (const camp of town.wanderCamps) {
    for (let i = 0; i < camp.count; i++) {
      people.push({ id: id(), job: 'wanderer', x: camp.x + (rng() * 20 - 10), spirit: CONFIG.SPIRIT_START,
        despaired: false, task: null, fleeT: 0, homeX: camp.x });
    }
  }
  const buildings = [{ id: id(), type: 'hearth', x: town.hearthX, stage: 1, built: true, progress: 0, paid: 0,
    hp: CONFIG.BLDG_HP, maxHp: CONFIG.BLDG_HP, growT: 0 }];
  for (const s of town.sites) {
    const pre = (town.prebuilt || []).includes(s.type);
    buildings.push({ id: id(), type: s.type, x: s.x, stage: pre ? 1 : 0, built: pre, progress: 0, paid: 0,
      hp: pre ? CONFIG.BLDG_HP : 0, maxHp: pre ? CONFIG.BLDG_HP : 0, growT: 0 });
  }
  const villages = town.villages.map(v => ({ id: id(), kind: v.kind, x: v.x, hp: CONFIG.VILLAGE_HP, destroyed: false }));

  return {
    t: 0, seed, rng,
    clock: { day: 1, phase: 'day', phaseT: 0 },
    king: { type: kingType, x: town.hearthX, dir: 1, coins: CONFIG.START_COINS, item: { id: ITEM_FOR[kingType], cd: 0, activeT: 0, x: 0 } },
    people, buildings, creatures: [], villages, groundCoins: [],
    land: { l: town.land[0], r: town.land[1] },
    buffs: { spearT: 0, gloveT: 0 },
    assaultFunded: false, assault: null,
    events: [], outcome: null,
    nextId,
  };
}

export function newId(state) { return state.nextId++; }
