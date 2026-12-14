// Every sprite the game draws. The art export must produce all of these.
export const KINGS = ['warrior', 'healer', 'farmer', 'economist'];
export const JOBS = ['wanderer', 'villager', 'builder', 'archer', 'farmer', 'cheerer', 'knight'];
export const ITEMS = ['spear', 'grimoire', 'fertilizer', 'glove'];

export const REQUIRED_SPRITES = [
  ...KINGS.flatMap(k => [0, 1, 2, 3].map(i => `king_${k}_${i}`).concat(`king_${k}_cast`)),
  ...JOBS.flatMap(j => [`person_${j}_0`, `person_${j}_1`, `person_${j}_despair`]),
  'fear_crawl_0', 'fear_crawl_1', 'fear_scare', 'sludge_0', 'sludge_1', 'sludge_slam',
  'hearth_1', 'hearth_2', 'hearth_3', 'wall_1', 'wall_2', 'wall_3',
  'tower', 'home', 'stall', 'farm', 'farm_young', 'stage', 'banner', 'site', 'village_fear', 'village_sludge',
  'tree_leafy_0', 'tree_leafy_1', 'tree_leafy_2', 'tree_leafy_3', 'tree_pine_0', 'tree_pine_1',
  'tree_dead_0', 'tree_dead_1', 'tree_dead_2', 'tree_dead_3', 'coin',
  ...ITEMS.map(i => `icon_${i}`),
];
