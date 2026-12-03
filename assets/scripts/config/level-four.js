import { footprint, key, obstacleHealth } from './level-shared.js';
import { levelOne } from './level-one.js';

const grid = levelOne.grid;
const route = [[0, 2], [5, 2], [5, 5], [9, 5], [9, 2], [14, 2], [14, 6], [20, 6]];
const lengths = route.slice(1).map(([x, y], i) => Math.abs(x - route[i][0]) + Math.abs(y - route[i][1]));
const furniture = [
  // Meeting area and shared storage by the entrance.
  ['meeting-round', 2, 0, 2, 2], ['cabinet-short', 4, 0, 2, 1],
  ['desk-double', 1, 4, 3, 2], ['cabinet-short', 2, 6, 2, 1],
  ['planter-long', 2, 8, 3, 1],
  // Break area and the plant blocking the middle bend.
  ['planter-short', 7, 1, 2, 1], ['cabinet-long', 10, 0, 3, 1],
  ['plant-single', 8, 4, 1, 1], ['desk-single', 7, 6, 2, 2],
  ['desk-double', 10, 3, 3, 2], ['cabinet-short', 11, 5, 2, 1],
  ['meeting-long', 10, 7, 4, 2],
  // Workstations and filing space near the exit.
  ['desk-double', 16, 0, 3, 2], ['cabinet-short', 17, 2, 2, 1],
  ['desk-single', 16, 3, 2, 2], ['plant-single', 19, 3, 1, 1],
  ['cabinet-short', 18, 4, 2, 1], ['planter-short', 16, 7, 2, 1],
  ['cabinet-short', 17, 8, 2, 1],
];

function createTiles() {
  const tiles = new Map();
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) tiles.set(key(x, y), 'free');
  }
  for (const [i, [x, y]] of route.slice(0, -1).entries()) {
    const [endX, endY] = route[i + 1];
    for (let step = 0; step <= lengths[i]; step++) {
      tiles.set(key(x + Math.sign(endX - x) * step, y + Math.sign(endY - y) * step), 'road');
    }
  }
  for (const id of [key(0, 1), key(0, 3), ...footprint(18, 5, 3, 1), ...footprint(18, 7, 3, 1)]) {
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
    if (cells.some(id => tiles.get(id) !== 'free')) throw new Error(`Invalid level four furniture at ${x},${y}`);
    const maxHp = obstacleHealth[type];
    const obstacle = { id: `level-four-${x}-${y}`, kind: 'obstacle', type, x, y, w, h, cells, maxHp, hp: maxHp };
    for (const id of cells) tiles.set(id, obstacle);
  }
  return tiles;
}

export const levelFour = {
  grid, paths: [route], lengths: [lengths], routeTotals: [lengths.reduce((total, length) => total + length, 0)],
  entrances: [route[0]], goal: route[route.length - 1], createTiles, gold: 200, reward: undefined,
  waves: [
    { ...levelOne.waves[0], count: 7, speed: .70, interval: 8, spawnGap: 1.5,
      roster: { 4: 'progress-chaser' }, batchStarts: { 0: 4, 4: 3 } },
    { ...levelOne.waves[1], count: 9, speed: .72, interval: 9, spawnGap: 1.6,
      roster: { 1: 'progress-chaser', 6: 'blame-shifter' }, batchStarts: { 0: 3, 3: 3, 6: 3 } },
    { ...levelOne.waves[2], count: 11, speed: .74, interval: 9, spawnGap: 1.7,
      roster: { 2: 'progress-chaser', 5: 'blame-shifter', 8: 'progress-chaser' },
      batchStarts: { 0: 3, 3: 3, 6: 3, 9: 2 } },
  ],
};
