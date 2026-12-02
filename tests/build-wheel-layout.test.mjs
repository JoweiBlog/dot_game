import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildWheelSlots, wheelItemRadius } from '../assets/scripts/ui/build-wheel-layout.js';

const board = { x: 24, y: 90, w: 1071, h: 510 };
const points = [
  { x: 560, y: 345 },
  ...[49.5, 1049.5].flatMap(x => [115.5, 574.5].map(y => ({ x, y }))),
];

test('the six weapon slots fit the board at the center and four corners without overlap', () => {
  for (const tile of points) {
    const slots = buildWheelSlots(tile, board);
    assert.equal(slots.length, 6);
    for (const [i, slot] of slots.entries()) {
      assert.ok(slot.x >= board.x + wheelItemRadius && slot.x <= board.x + board.w - wheelItemRadius);
      assert.ok(slot.y >= board.y + wheelItemRadius && slot.y <= board.y + board.h - wheelItemRadius);
      for (const other of slots.slice(i + 1)) {
        assert.ok(Math.hypot(slot.x - other.x, slot.y - other.y) > wheelItemRadius * 2);
      }
    }
  }
});

test('the first two slots sit next to each other above an interior tile', () => {
  const tile = points[0];
  const [first, second] = buildWheelSlots(tile, board);
  assert.ok(first.x < tile.x && second.x > tile.x);
  assert.ok(first.y < tile.y && second.y < tile.y);
  assert.ok(Math.abs(first.y - second.y) < 1e-8);
});
