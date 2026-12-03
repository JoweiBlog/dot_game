import { footprint, key, obstacleHealth } from './level-shared.js';
import { levelOne } from './level-one.js';

const grid = levelOne.grid;
const route = [[0, 2], [11, 2], [11, 5], [6, 5], [6, 7], [20, 7]];
const lengths = [11, 3, 5, 2, 14];
const goal = route[route.length - 1];
const furniture = [
  ['meeting-round', 3, 0, 2, 2], ['planter-short', 6, 0, 2, 1],
  ['desk-single', 2, 4, 2, 2], ['cabinet-short', 0, 4, 2, 1],
  ['desk-single', 8, 3, 2, 2], ['desk-double', 14, 3, 3, 2],
  ['cabinet-short', 17, 3, 2, 1], ['desk-single', 14, 5, 2, 2],
  ['cabinet-short', 16, 5, 2, 1], ['plant-single', 12, 5, 1, 1],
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
  for (const id of [key(0, 1), key(0, 3), ...footprint(18, 6, 3, 1), ...footprint(18, 8, 3, 1)]) {
    tiles.set(id, 'protected');
  }
  const edgePlants = [];
  for (const x of [0, grid.cols - 1]) {
    for (let y = 0; y < grid.rows; y++) {
      if (tiles.get(key(x, y)) === 'free' && !(x === 0 && y === 4)) edgePlants.push(['plant-single', x, y, 1, 1]);
    }
  }
  for (const [type, x, y, w, h] of [...furniture, ...edgePlants]) {
    const cells = footprint(x, y, w, h);
    if (cells.some(id => tiles.get(id) !== 'free')) throw new Error(`Invalid level three furniture at ${x},${y}`);
    const maxHp = obstacleHealth[type];
    const obstacle = { id: `level-three-${x}-${y}`, kind: 'obstacle', type, x, y, w, h, cells, maxHp, hp: maxHp };
    for (const id of cells) tiles.set(id, obstacle);
  }
  return tiles;
}

export const levelThree = {
  grid, paths: [route], lengths: [lengths], routeTotals: [35],
  entrances: [route[0]], goal, createTiles, gold: 160, reward: undefined,
  waves: [
    { ...levelOne.waves[0], count: 6, speed: .72, interval: 8, spawnGap: 2.4,
      roster: { 3: 'progress-chaser' }, batchStarts: { 0: 3, 3: 1, 4: 2 }, spawnGapByType: { 'progress-chaser': 4.5 } },
    { ...levelOne.waves[1], count: 9, speed: .74, interval: 9, spawnGap: 2.4,
      roster: { 1: 'progress-chaser', 5: 'progress-chaser' }, batchStarts: { 0: 3, 3: 3, 6: 3 }, spawnGapByType: { 'progress-chaser': 4.5 } },
    { ...levelOne.waves[2], count: 11, speed: .75, interval: 9, spawnGap: 2.4,
      roster: { 1: 'progress-chaser', 5: 'progress-chaser', 9: 'blame-shifter' }, batchStarts: { 0: 3, 3: 3, 6: 3, 9: 2 },
      spawnGapByType: { 'progress-chaser': 4.5, 'blame-shifter': 4.5 } },
  ],
};
