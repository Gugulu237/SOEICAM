"use client";

// Register fixed layout boxes only. The CSS moves their artwork, never the
// measured boxes, so scrolling backwards produces exactly the same poses.
const regions = new Set<HTMLElement>();
let frame = 0;
let reduce: MediaQueryList | undefined;
let resize: ResizeObserver | undefined;

const unit = (n: number) => Math.min(1, Math.max(0, n)).toFixed(4);

function render() {
  frame = 0;
  if (reduce?.matches) return;
  const viewport = window.innerHeight;
  const header = document.querySelector(".site-header")?.clientHeight ?? 0;
  const poses = [];
  // Batch reads ahead of writes. Pages with many products share one frame.
  for (const el of regions) {
    const { top, bottom, height } = el.getBoundingClientRect();
    if (height === 0 || top > viewport + 100 || bottom < -100) continue;
    const entry = Math.min(height + 64, viewport * 0.52);
    const exit = Math.min(height, viewport * 0.9);
    poses.push({
      el,
      approach: unit(1 - (viewport - top) / entry),
      departure: unit((header - top) / exit),
    });
  }
  for (const { el, approach, departure } of poses) {
    if (el.style.getPropertyValue("--approach") !== approach)
      el.style.setProperty("--approach", approach);
    if (el.style.getPropertyValue("--departure") !== departure)
      el.style.setProperty("--departure", departure);
  }
}

function schedule() {
  if (!frame && !reduce?.matches) frame = requestAnimationFrame(render);
}

// React runs the returned cleanup on unmount, including filtered catalogue tiles.
export function followScroll(el: HTMLElement | null) {
  if (!el) return;
  if (!regions.size) {
    reduce = matchMedia("(prefers-reduced-motion: reduce)");
    reduce.addEventListener("change", schedule);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    resize = new ResizeObserver(schedule);
    resize.observe(document.body);
  }
  regions.add(el);
  resize?.observe(el);
  schedule();
  return () => {
    regions.delete(el);
    resize?.unobserve(el);
    if (regions.size) return;
    resize?.disconnect();
    reduce?.removeEventListener("change", schedule);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    cancelAnimationFrame(frame);
    frame = 0;
  };
}
