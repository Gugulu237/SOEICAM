// A positive distance follows the pointer to the right (previous product).
export function swipeAxis(x: number, y: number) {
  if (Math.max(Math.abs(x), Math.abs(y)) < 7) return "pending";
  return Math.abs(x) > Math.abs(y) * 1.25 ? "horizontal" : "vertical";
}

export function swipeSpan(width: number) {
  return Math.max(144, Math.min(300, Math.round(width * 0.55)));
}

export function completesSwipe(dx: number, span: number, elapsed: number) {
  const distance = Math.abs(dx);
  return (
    distance >= span * 0.23 ||
    (distance >= 20 && distance >= Math.max(elapsed, 1) * 0.45)
  );
}

export function neighbour<T>(items: T[], index: number, dx: number) {
  return items[(index + (dx < 0 ? 1 : -1) + items.length) % items.length];
}
