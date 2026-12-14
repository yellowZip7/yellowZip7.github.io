// Layout of the first forest town. All x values are world pixels.
export const TOWN1 = Object.freeze({
  hearthX: 1200,
  prebuilt: ['stall'],
  land: [1000, 1400],
  wanderCamps: [{ x: 880, count: 3 }, { x: 1540, count: 3 }],
  sites: [
    { type: 'wall', x: 1060 }, { type: 'wall', x: 1340 },
    { type: 'tower', x: 1090 }, { type: 'banner', x: 1110 },
    { type: 'home', x: 1150 }, { type: 'stall', x: 1180 },
    { type: 'stage', x: 1220 }, { type: 'home', x: 1250 },
    { type: 'farm', x: 1300 },
  ],
  villages: [{ kind: 'fear', x: 200 }, { kind: 'sludge', x: 2200 }],
});
