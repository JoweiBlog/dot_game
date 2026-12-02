export const weaponActionButton = { width: 112, height: 46, gap: 6 };

/** Positions and hit rectangles share top-left coordinates in design pixels. */
export function weaponActionLayout(object, bounds, button = weaponActionButton) {
  const { width, height, gap } = button;
  const clampX = x => Math.max(bounds.left, Math.min(x, bounds.right - width));
  const clampY = y => Math.max(bounds.top, Math.min(y, bounds.bottom - height));
  const x = clampX(object.x + object.w / 2 - width / 2);
  const beside = () => {
    const right = object.x + object.w + gap;
    return {
      x: clampX(right + width <= bounds.right ? right : object.x - width - gap),
      y: clampY(object.y + object.h / 2 - height / 2),
    };
  };
  const above = object.y - height - gap;
  const below = object.y + object.h + gap;
  const upgrade = above >= bounds.top ? { x, y: above } : beside();
  const remove = below + height <= bounds.bottom ? { x, y: below } : beside();
  return { upgrade, remove };
}
