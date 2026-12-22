"use client";

// Keep in sync with the catalogue @supports block in motion.css. In supporting
// browsers even a long product grid needs no JavaScript scroll tracking.
const tileTimeline =
  typeof CSS !== "undefined" &&
  CSS.supports(
    "(view-timeline-name: --tile) and (animation-timeline: --tile) and (animation-range-end: entry min(100% + 64px, 52dvh))",
  );
// Keep tracking available if the user rotates to a wider viewport.
const mobileHeroTimeline =
  typeof CSS !== "undefined" &&
  CSS.supports(
    "(view-timeline-inset: 1px 0) and (animation-timeline: --hero) and (animation-range: exit-crossing 0% exit-crossing min(100%, 90dvh))",
  )
    ? matchMedia("(max-width: 740px)")
    : null;

type Region = {
  el: HTMLElement;
  hero: boolean;
  enters: boolean;
  exits: boolean;
};

const regions = new Map<Element, Region>();
const nearby = new Set<Region>();
let frame = 0;
let reduce: MediaQueryList | undefined;
let resize: ResizeObserver | undefined;
let visibility: IntersectionObserver | undefined;
let header: Element | null;

const unit = (n: number) => Math.min(1, Math.max(0, n)).toFixed(4);

function render() {
  frame = 0;
  if (reduce?.matches || !nearby.size) return;
  const viewport = window.innerHeight;
  const offset = header?.clientHeight ?? 0;
  const changes: [CSSStyleDeclaration, string, string][] = [];

  // Read only stationary boxes, then apply changed values together. Avoid
  // invalidating a whole card's styles as it exits if it only animates on entry.
  for (const { el, hero, enters, exits } of nearby) {
    if (hero && mobileHeroTimeline?.matches) continue;
    const { top, bottom, height } = el.getBoundingClientRect();
    if (!height || top > viewport + 100 || bottom < -100) continue;
    const style = el.style;
    if (enters) {
      const distance = Math.min(height + 64, viewport * 0.52);
      const value = unit(1 - (viewport - top) / distance);
      if (style.getPropertyValue("--approach") !== value)
        changes.push([style, "--approach", value]);
    }
    if (exits) {
      const distance = Math.min(height, viewport * 0.9);
      const value = unit((offset - top) / distance);
      if (style.getPropertyValue("--departure") !== value)
        changes.push([style, "--departure", value]);
    }
  }
  for (const [style, name, value] of changes) style.setProperty(name, value);
}

function schedule() {
  if (!frame && nearby.size && !reduce?.matches)
    frame = requestAnimationFrame(render);
}

function observe(region: Region) {
  if (visibility) visibility.observe(region.el);
  else nearby.add(region);
  resize?.observe(region.el);
  schedule();
}

function updateMotion() {
  if (!regions.size || reduce?.matches) {
    visibility?.disconnect();
    resize?.disconnect();
    visibility = resize = undefined;
    nearby.clear();
    header = null;
    cancelAnimationFrame(frame);
    frame = 0;
    return;
  }
  header = document.querySelector(".site-header");
  if (typeof IntersectionObserver !== "undefined") {
    visibility = new IntersectionObserver(
      (entries, observer) => {
        if (observer !== visibility) return;
        for (const { target, isIntersecting } of entries) {
          const region = regions.get(target);
          if (!region) continue;
          if (isIntersecting) nearby.add(region);
          else nearby.delete(region);
        }
        schedule();
      },
      { rootMargin: "160px 0px" },
    );
  }
  resize = new ResizeObserver(schedule);
  resize.observe(document.body);
  for (const region of regions.values()) observe(region);
}

// React runs the returned cleanup on unmount, including filtered catalogue tiles.
export function followScroll(el: HTMLElement | null) {
  if (!el) return;
  if (tileTimeline && el.matches(".yola-tile-art")) return;

  const region = {
    el,
    hero: el.matches?.(".y-hero"),
    enters: !el.matches?.(
      ".y-hero, .yola-lineup, .yola-detail-layout, .yola-preview",
    ),
    exits: !el.matches?.(".y-heading, .y-range-panel, .y-social, .yola-tile-art"),
  };
  regions.set(el, region);
  if (regions.size === 1) {
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    reduce = matchMedia("(prefers-reduced-motion: reduce)");
    reduce.addEventListener("change", updateMotion);
    updateMotion();
  } else if (!reduce?.matches) {
    observe(region);
  }
  return () => {
    regions.delete(el);
    nearby.delete(region);
    visibility?.unobserve(el);
    resize?.unobserve(el);
    if (regions.size) return;
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    reduce?.removeEventListener("change", updateMotion);
    updateMotion();
  };
}
