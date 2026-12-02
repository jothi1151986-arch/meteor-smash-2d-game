export function circlesCollide(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = (a.radius || 0) + (b.radius || 0);
  return dx * dx + dy * dy <= r * r;
}

export function distanceSq(x1, y1, x2, y2) {
  const dx = x1 - x2;
  const dy = y1 - y2;
  return dx * dx + dy * dy;
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

// Segment (x1,y1)->(x2,y2) intersecting circle (cx,cy,cr)
export function segmentCircleCollide(x1, y1, x2, y2, cx, cy, cr) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return distanceSq(x1, y1, cx, cy) <= cr * cr;
  }
  let t = ((cx - x1) * dx + (cy - y1) * dy) / lenSq;
  t = clamp(t, 0, 1);
  const nearX = x1 + t * dx;
  const nearY = y1 + t * dy;
  return distanceSq(nearX, nearY, cx, cy) <= cr * cr;
}
