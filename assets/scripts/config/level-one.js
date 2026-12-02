import { footprint, key, obstacleHealth } from './level-shared.js';

const grid = { cols: 21, rows: 9, cell: 61.2 };
const roadRow = Math.floor(grid.rows / 2);
const goal = [grid.cols - 1, roadRow];
const paths = [[[0, roadRow], goal]];

const furniture = [
  ['cabinet-short', 2, 2, 2, 1],
  ['desk-double', 4, 1, 3, 2],
  ['desk-single', 7, 1, 2, 2],
  ['planter-short', 9, 1, 2, 1],
  ['desk-double', 12, 1, 3, 2],
  ['desk-single', 15, 1, 2, 2],
  ['cabinet-short', 17, 2, 2, 1],
  ['plant-single', 3, roadRow - 1, 1, 1],
  ['plant-single', 7, roadRow - 1, 1, 1],
  ['plant-single', 12, roadRow - 1, 1, 1],
  ['plant-single', 5, roadRow + 1, 1, 1],
  ['plant-single', 13, roadRow + 1, 1, 1],
  ['planter-short', 2, 7, 2, 1],
  ['meeting-round', 5, 6, 2, 2],
  ['desk-single', 7, 6, 2, 2],
  ['desk-double', 12, 6, 3, 2],
  ['planter-long', 16, 7, 3, 1],
];

function createTiles() {
  const tiles = new Map();
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) tiles.set(key(x, y), y === roadRow ? 'road' : 'free');
  }
  for (const id of [...footprint(goal[0] - 2, roadRow - 1, 3, 3), key(0, roadRow - 1)]) {
    if (tiles.get(id) === 'free') tiles.set(id, 'protected');
  }
  const edgePlants = [];
  for (const x of [0, grid.cols - 1]) {
    for (let y = 0; y < grid.rows; y++) {
      if (tiles.get(key(x, y)) === 'free') edgePlants.push(['plant-single', x, y, 1, 1]);
    }
  }
  for (const [type, x, y, w, h] of [...furniture, ...edgePlants]) {
    const cells = footprint(x, y, w, h);
    if (cells.some(id => tiles.get(id) !== 'free')) {
      throw new Error(`Invalid level one furniture placement at ${x},${y}`);
    }
    const maxHp = obstacleHealth[type];
    const obstacle = { id: `level-one-${x}-${y}`, kind: 'obstacle', type, x, y, w, h, cells, maxHp, hp: maxHp };
    for (const id of cells) tiles.set(id, obstacle);
  }
  return tiles;
}

export const levelOne = {
  grid, paths, roadRow, lengths: [[goal[0]]], routeTotals: [goal[0]], entrances: paths.map(path => path[0]), goal,
  createTiles, gold: 120, reward: 'projector',
  waves: [
    { title: '第一批同事', count: 5, interval: 4, hp: 75, speed: .70, reward: 16 },
    { title: '有人来甩锅', count: 7, interval: 5.5, hp: 85, speed: .73, reward: 17,
      roster: { 2: 'blame-shifter' }, batchStarts: { 0: 2, 2: 2, 4: 3 } },
    { title: '最后一批同事', count: 9, interval: 4.5, hp: 90, speed: .75, reward: 18,
      roster: { 2: 'blame-shifter', 6: 'blame-shifter' }, batchStarts: { 0: 2, 2: 2, 4: 2, 6: 3 } },
  ],
};
