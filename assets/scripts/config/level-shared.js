// Grid helpers and obstacle base stats shared by every office map.
export const key = (x, y) => `${x},${y}`;
export const footprint = (x, y, w, h) => Array.from({ length: w * h }, (_, i) =>
  key(x + (i % w), y + Math.floor(i / w)));

// Base health by furniture type. Maps reuse these values unless a level overrides them.
export const obstacleHealth = {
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
