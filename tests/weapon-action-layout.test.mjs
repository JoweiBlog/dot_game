import assert from 'node:assert/strict';
import test from 'node:test';
import { weaponActionButton as button, weaponActionLayout } from '../assets/scripts/ui/weapon-action-layout.js';

import { levelOne } from '../assets/scripts/config/level-one.js';

const bounds = { left: 60, right: 1060, top: 48, bottom: 566 };
const layout = (x, y) => weaponActionLayout({ x, y, w: 48, h: 48 }, bounds, button);

test('upgrade is above and removal below a central weapon', () => {
  assert.deepEqual(layout(536, 282), { upgrade: { x: 504, y: 230 }, remove: { x: 504, y: 336 } });
});
test('bottom removal moves right, except at the right corner where it moves left', () => {
  assert.deepEqual(layout(56, 522).remove, { x: 110, y: 520 });
  assert.deepEqual(layout(536, 522).remove, { x: 590, y: 520 });
  assert.deepEqual(layout(1016, 522).remove, { x: 898, y: 520 });
});
test('every map cell keeps both controls visible, separate and outside the weapon', () => {
  for (const grid of [
    { cols: 21, rows: 10, cell: 51, top: 90, safeTop: 48 },
    { ...levelOne.grid, top: 62, safeTop: 66 },
  ]) for (let row = 0; row < grid.rows; row++) for (let col = 0; col < grid.cols; col++) {
    const left = (1120 - grid.cols * grid.cell) / 2;
    const bounds = { left: left + 4, right: 1120 - left - 4, top: grid.safeTop, bottom: grid.top + grid.rows * grid.cell - 4 };
    const x = left + col * grid.cell, y = grid.top + row * grid.cell;
    const { upgrade, remove } = weaponActionLayout({ x, y, w: grid.cell, h: grid.cell }, bounds);
    for (const point of [upgrade, remove]) {
      assert.ok(point.x >= bounds.left && point.x + button.width <= bounds.right);
      assert.ok(point.y >= bounds.top && point.y + button.height <= bounds.bottom);
      assert.ok(point.x + button.width <= x || point.x >= x + grid.cell || point.y + button.height <= y || point.y >= y + grid.cell);
    }
    assert.ok(upgrade.y + button.height <= remove.y || upgrade.x + button.width <= remove.x || remove.x + button.width <= upgrade.x);
  }
});
