// The floor plan follows the approved reference, snapped to playable cells.
export const paths = [
  [[0,2],[9,2],[9,1],[11,1],[11,2],[16,2],[16,5],[20,5]],
  [[0,6],[2,6],[2,7],[5,7],[5,6],[8,6],[8,8],[12,8],[12,6],[16,6],[16,5],[20,5]],
];
export const cols = 21,
  rows = 10;
export const key = (x, y) => `${x},${y}`;
export const roads = new Map();
export const roadDirections = new Map();
// Use actual path connections rather than neighboring road cells to choose the road sprite.
export const lengths = paths.map((path) =>
  path.slice(1).map(([x, y], i) => {
    const [a, b] = path[i];
    const dx = Math.sign(x - a),
      dy = Math.sign(y - b);
    const outgoing = dx === 1 ? 2 : dx === -1 ? 8 : dy === 1 ? 4 : 1;
    const incoming = outgoing < 4 ? outgoing * 4 : outgoing / 4;
    const length = Math.abs(x - a) + Math.abs(y - b);
    for (let n = 0; n <= length; n++) {
      const id = key(a + dx * n, b + dy * n);
      if (n < length) roadDirections.set(id, outgoing);
      roads.set(
        id,
        (roads.get(id) ?? 0) |
          (n > 0 ? incoming : 0) |
          (n < length ? outgoing : 0),
      );
    }
    return length;
  }),
);
export const entrances = paths.map((path) => path[0]);
export const exit = [18, 5], goal = [20, 5];
const furniture = [
  ['meeting-long', 6, 3, 4, 2],
  ['meeting-round', 18, 7, 3, 2],
  ['desk-single', 1, 4, 2, 2],
  ['desk-single', 3, 4, 2, 2],
  ['desk-single', 10, 3, 2, 2],
  ['desk-single', 13, 4, 2, 2],
  ['desk-single', 18, 1, 2, 2],
  ['desk-single', 5, 8, 2, 2],
  ['desk-double', 13, 8, 4, 2],
  ['plant-single', 0, 0, 1, 1],
  ['plant-single', 2, 3, 1, 1],
  ['plant-single', 20, 3, 1, 1],
  ['plant-single', 4, 6, 1, 1],
  ['plant-single', 9, 7, 1, 1],
  ['plant-single', 17, 6, 1, 1],
  ['plant-single', 0, 8, 1, 1],
  ['planter-short', 3, 1, 2, 1],
  ['planter-long', 12, 3, 3, 1],
  ['cabinet-long', 1, 0, 3, 1],
  ['cabinet-long', 6, 0, 3, 1],
  ['cabinet-long', 12, 0, 3, 1],
  ['cabinet-long', 17, 0, 3, 1],
  ['cabinet-short', 3, 9, 2, 1],
  ['cabinet-long', 9, 9, 3, 1],
  ['cabinet-long', 18, 9, 3, 1],
];
const obstacleHealth = {
  'plant-single': 24,
  'planter-short': 36,
  'planter-long': 48,
  'cabinet-short': 36,
  'cabinet-long': 48,
  'desk-single': 48,
  'desk-double': 72,
  'meeting-round': 60,
  'meeting-long': 72,
};
export function footprint(x, y, w, h) {
  return Array.from({ length: w * h }, (_, i) =>
    key(x + (i % w), y + Math.floor(i / w)),
  );
}
const layout = new Map();
const fixtures = new Set([
  ...entrances.map(([x, y]) => key(x, y - 1)),
  ...footprint(goal[0] - 2, goal[1] - 1, 3, 3),
]);
for (let y = 0; y < rows; y++)
  for (let x = 0; x < cols; x++) {
    const id = key(x, y);
    layout.set(id, roads.has(id) ? 'road' : fixtures.has(id) ? 'protected' : null);
  }
function addFurniture(type, x, y, w, h) {
  const cells = footprint(x, y, w, h);
  if (cells.some((id) => layout.get(id) !== null))
    throw new Error('Invalid furniture placement');
  const maxHp = obstacleHealth[type];
  const object = { id: `office-${x}-${y}`, kind: 'obstacle', type, x, y, w, h, cells, maxHp };
  for (const id of cells) layout.set(id, object);
}
for (const item of furniture) addFurniture(...item);
// Carpet that remains after placing furniture and fixed fixtures is buildable.
for (const [id, tile] of layout) {
  if (tile === null) layout.set(id, 'free');
}

// Each occupied cell points to the same object, so any cell selects the entire item.
export function createLevelTiles() {
  const tiles = new Map(layout);
  for (const tile of new Set(layout.values())) {
    if (tile?.kind !== 'obstacle') continue;
    const obstacle = { ...tile, hp: tile.maxHp };
    for (const id of obstacle.cells) tiles.set(id, obstacle);
  }
  return tiles;
}
