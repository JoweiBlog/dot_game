import assert from 'node:assert/strict';
import test from 'node:test';
import { weaponActionLayout } from '../assets/scripts/ui/weapon-action-layout.js';

const bounds = { left: 60, right: 1060, top: 48, bottom: 566 };
const button = { width: 90, height: 36, gap: 6 };
const layout = (x, y) => weaponActionLayout({ x, y, w: 48, h: 48 }, bounds, button);

test('upgrade is above and removal below a central weapon', () => {
  assert.deepEqual(layout(536, 282), { upgrade: { x: 515, y: 240 }, remove: { x: 515, y: 336 } });
});
test('bottom removal moves right, except at the right corner where it moves left', () => {
  assert.deepEqual(layout(56, 522).remove, { x: 110, y: 528 });
  assert.deepEqual(layout(536, 522).remove, { x: 590, y: 528 });
  assert.deepEqual(layout(1016, 522).remove, { x: 920, y: 528 });
});
test('every map cell keeps both controls visible, separate and outside the weapon', () => {
  for (let row = 0; row < 10; row++) for (let col = 0; col < 21; col++) {
    const x = 56 + col * 48, y = 90 + row * 48;
    const { upgrade, remove } = layout(x, y);
    for (const point of [upgrade, remove]) {
      assert.ok(point.x >= bounds.left && point.x + button.width <= bounds.right);
      assert.ok(point.y >= bounds.top && point.y + button.height <= bounds.bottom);
      assert.ok(point.x + button.width <= x || point.x >= x + 48 || point.y + button.height <= y || point.y >= y + 48);
    }
    assert.ok(upgrade.y + button.height <= remove.y || upgrade.x + button.width <= remove.x || remove.x + button.width <= upgrade.x);
  }
});
