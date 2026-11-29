/** Positions and hit rectangles share top-left coordinates in design pixels. */
export function weaponActionLayout(object, bounds, button) {
  const { width, height, gap } = button;
  const clampX = x => Math.max(bounds.left, Math.min(x, bounds.right - width));
  const clampY = y => Math.max(bounds.top, Math.min(y, bounds.bottom - height));
  const x = clampX(object.x + object.w / 2 - width / 2);
  const upgrade = { x, y: clampY(object.y - height - gap) };
  let remove = { x, y: object.y + object.h + gap };
  if (remove.y + height > bounds.bottom) {
    const right = object.x + object.w + gap;
    remove = {
      x: clampX(right + width <= bounds.right ? right : object.x - width - gap),
      y: clampY(object.y + object.h / 2 - height / 2),
    };
  }
  return { upgrade, remove };
}
