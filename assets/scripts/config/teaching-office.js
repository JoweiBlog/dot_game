import { cols, rows, footprint, key } from './level-one.js';

const roadRow = 6;
const paths = [[[0, roadRow], [20, roadRow]]];
const goal = [20, roadRow];
const columns = [[0, 2], [0, 9], [20, 2], [20, 9]];
const tutorial = { build: { x: 9, y: 5 }, obstacle: { x: 11, y: 5 }, grant: 5 };

function createTiles() {
  const tiles = new Map();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) tiles.set(key(x, y), y === roadRow ? 'road' : 'free');
  }
  for (const id of [...footprint(18, roadRow - 1, 3, 3), key(0, roadRow - 1), ...columns.map(([x, y]) => key(x, y))]) {
    if (tiles.get(id) === 'free') tiles.set(id, 'protected');
  }
  for (const [type, x, y, w, h, maxHp] of [
    ...[1, 6, 11, 16].flatMap(x => [1, 3].map(y => ['desk-double', x, y, 4, 2, 72])),
    ...[1, 7, 13, 17].map(x => ['cabinet-short', x, 0, 2, 1, 56]),
    ['planter-short', 2, 5, 2, 1, 40],
    ['plant-single', 6, 5, 1, 1, 24],
    ['plant-single', tutorial.obstacle.x, tutorial.obstacle.y, 1, 1, 24],
    ['planter-short', 15, 5, 2, 1, 40],
    ['plant-single', 1, 7, 1, 1, 24],
    ['planter-long', 5, 7, 3, 1, 54],
    ['plant-single', 12, 7, 1, 1, 24],
    ['planter-short', 15, 7, 2, 1, 40],
    ['desk-double', 2, 8, 4, 2, 72],
    ['meeting-round', 8, 8, 3, 2, 60],
    ['desk-single', 13, 8, 2, 2, 48],
    ['cabinet-short', 16, 9, 2, 1, 56],
    ['plant-single', 19, 8, 1, 1, 24],
  ]) {
    const cells = footprint(x, y, w, h);
    if (cells.some(id => tiles.get(id) !== 'free')) throw new Error('Invalid teaching office furniture placement');
    const obstacle = { id: `teaching-${x}-${y}`, kind: 'obstacle', type, x, y, w, h, cells, maxHp, hp: maxHp };
    for (const id of cells) tiles.set(id, obstacle);
  }
  return tiles;
}

export const teachingOffice = {
  paths, columns, roadRow, tutorial, lengths: [[20]], routeTotals: [20], entrances: paths.map(path => path[0]), goal,
  createTiles, gold: 120, reward: 'projector',
  waves: [
    { title: '第一批同事', count: 5, interval: 4, hp: 75, speed: .70, reward: 16 },
    { title: '有人来甩锅', count: 7, interval: 5.5, hp: 85, speed: .73, reward: 17,
      roster: { 2: 'blame-shifter' }, batchStarts: { 0: 2, 2: 2, 4: 3 } },
    { title: '最后一批同事', count: 9, interval: 4.5, hp: 90, speed: .75, reward: 18,
      roster: { 2: 'blame-shifter', 6: 'blame-shifter' }, batchStarts: { 0: 2, 2: 2, 4: 2, 6: 3 } },
  ],
};
