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

// Both photos stay front-facing. The old pack dips into the splash while
// the next one rises over it and settles gently into the original pose.
export type SwipeLayer = "out" | "in" | "splash" | "art" | "nextArt" | "wash";
const clamp = (value: number) => Math.max(0, Math.min(1, value));

export function swipePose(
  layer: SwipeLayer,
  progress: number,
  direction: number,
  travel: number,
) {
  const arc = 4 * progress * (1 - progress);
  if (layer === "wash") return { opacity: progress };
  if (layer === "splash") {
    const x = direction * (progress - 0.5) * travel * 0.6;
    return {
      opacity: arc * arc,
      transform: `translate3d(${x}px,${-14 * arc}%,0) scale(${direction * (0.48 + 0.52 * arc)},${arc})`,
    };
  }
  const incoming = layer === "in" || layer === "nextArt";
  const distance = incoming ? 1 - progress : progress;
  const offset = (incoming ? -direction : direction) * distance;
  if (layer === "art" || layer === "nextArt") {
    return {
      opacity: 1 - distance,
      transform: `translate3d(${offset * 3}%,0,0) scale(${1 + distance * 0.08})`,
    };
  }

  // Keep the two silhouettes apart even when a drag pauses halfway.
  const lift = incoming ? -6 : 6;
  const scale = incoming ? 1 - 0.35 * distance : 1 - 0.48 * distance;
  return {
    opacity: clamp((0.81 - distance) / 0.32),
    transform: `translate3d(${offset * travel}px,${lift * arc}%,0) scale(${scale})`,
  };
}
