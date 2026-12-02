export const wheelItemRadius = 32;
const wheelRadius = 118;
const slotAngles = [-108, -72, -144, -36, -180, 0];
const rotations = [0, 180, 90, -90, 45, -45, 135, -135];

/**
 * @param {{x:number,y:number}} tile
 * @param {{x:number,y:number,w:number,h:number}} board
 */
export function buildWheelSlots(tile, board) {
  const padding = wheelItemRadius + 10;
  const left = board.x + padding, right = board.x + board.w - padding;
  const top = board.y + padding, bottom = board.y + board.h - padding;
  const layouts = rotations.map(rotation => {
    const points = slotAngles.map(angle => {
      const rad = (angle + rotation) * Math.PI / 180;
      return { x: tile.x + Math.cos(rad) * wheelRadius, y: tile.y + Math.sin(rad) * wheelRadius };
    });
    const xs = points.map(point => point.x);
    const ys = points.map(point => point.y);
    const dx = Math.max(left - Math.min(...xs), Math.min(0, right - Math.max(...xs)));
    const dy = Math.max(top - Math.min(...ys), Math.min(0, bottom - Math.max(...ys)));
    return { shift: dx * dx + dy * dy, points: points.map(point => ({ x: point.x + dx, y: point.y + dy })) };
  });
  return layouts.reduce((best, layout) => layout.shift < best.shift ? layout : best).points;
}
