import { footprint, key, obstacleHealth } from './level-shared.js';
import { levelOne } from './level-one.js';

const grid = levelOne.grid;
const route = [[0, 2], [7, 2], [7, 6], [14, 6], [14, 3], [20, 3]];
const lengths = route.slice(1).map(([x, y], i) => Math.abs(x - route[i][0]) + Math.abs(y - route[i][1]));
const goal = route[route.length - 1];

const furniture = [
  // Meeting tables and shared storage north of the corridor.
  ['meeting-round', 3, 0, 2, 2], ['meeting-round', 6, 0, 2, 2],
  ['planter-short', 10, 0, 2, 1], ['cabinet-short', 12, 1, 2, 1],
  ['cabinet-short', 16, 1, 2, 1],
  // Filing and print preparation on the west side.
  ['desk-single', 2, 4, 2, 2], ['cabinet-short', 4, 4, 2, 1],
  ['desk-single', 2, 6, 2, 2], ['cabinet-short', 4, 6, 2, 1],
  ['planter-short', 4, 8, 2, 1],
  // Workstations and the furniture occupying the two later beam positions.
  ['cabinet-short', 12, 3, 2, 1], ['desk-single', 10, 4, 2, 2],
  ['plant-single', 15, 6, 1, 1], ['desk-single', 17, 5, 2, 2],
  ['desk-double', 10, 7, 3, 2], ['planter-long', 16, 8, 3, 1],
  ['cabinet-short', 17, 7, 2, 1],
];

function createTiles() {
  const tiles = new Map();
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) tiles.set(key(x, y), 'free');
  }
  for (const [i, [x, y]] of route.slice(0, -1).entries()) {
    const [endX, endY] = route[i + 1];
    const dx = Math.sign(endX - x), dy = Math.sign(endY - y);
    for (let step = 0; step <= lengths[i]; step++) tiles.set(key(x + dx * step, y + dy * step), 'road');
  }
  for (const id of [key(0, 1), key(0, 3), ...footprint(18, 2, 3, 1), ...footprint(18, 4, 3, 1)]) {
    tiles.set(id, 'protected');
  }
  const edgePlants = [];
  for (const x of [0, grid.cols - 1]) {
    for (let y = 0; y < grid.rows; y++) {
      if (tiles.get(key(x, y)) === 'free') edgePlants.push(['plant-single', x, y, 1, 1]);
    }
  }
  for (const [type, x, y, w, h] of [...furniture, ...edgePlants]) {
    const cells = footprint(x, y, w, h);
    if (cells.some(id => tiles.get(id) !== 'free')) throw new Error(`Invalid level two furniture at ${x},${y}`);
    const maxHp = obstacleHealth[type];
    const obstacle = { id: `level-two-${x}-${y}`, kind: 'obstacle', type, x, y, w, h, cells, maxHp, hp: maxHp };
    for (const id of cells) tiles.set(id, obstacle);
  }
  return tiles;
}

export const levelTwo = {
  grid, paths: [route], lengths: [lengths], routeTotals: [lengths.reduce((sum, length) => sum + length, 0)],
  entrances: [route[0]], goal, createTiles, gold: 160, reward: undefined,
  waves: [
    { ...levelOne.waves[0], count: 6, interval: 8, spawnGap: 2.3, batchStarts: { 0: 3, 3: 3 } },
    { ...levelOne.waves[1], count: 8, interval: 10, spawnGap: 2.4, spawnGapByType: { 'blame-shifter': 4.2 }, roster: { 4: 'blame-shifter' }, batchStarts: { 0: 3, 3: 3, 6: 2 } },
    { ...levelOne.waves[2], count: 11, interval: 10.5, spawnGap: 2.5, spawnGapByType: { 'blame-shifter': 4.5 }, roster: { 4: 'blame-shifter', 7: 'blame-shifter' }, batchStarts: { 0: 3, 3: 3, 6: 3, 9: 2 } },
  ],
};
