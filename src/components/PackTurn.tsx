"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import type { Product } from "@/lib/products";
import Image from "./BrandImage";
import { preparePrint } from "./packPrint";
import { packRenderer } from "./packProjection";
import { completesSwipe, neighbour, swipeAxis, swipeSpan } from "./packSwipe";

type Drag = {
  id: number;
  x: number;
  y: number;
  time: number;
  span: number;
  locked: boolean;
  reduce: boolean;
};
type Turn = {
  surface: HTMLElement;
  product: Product;
  current?: ReturnType<typeof packRenderer> | null;
  next?: ReturnType<typeof packRenderer> | null;
  layers?: HTMLElement[];
  target: Product;
  direction: number;
  progress: number;
  wanted: number;
  ready: boolean;
  frame: number;
  phase: "dragging" | "returning" | "committing" | "selected";
  timeout?: number;
};

function project(turn: Turn, incoming: boolean, progress: number) {
  const slot = incoming ? "next" : "current";
  if (turn[slot] === undefined) {
    const photo = turn.surface.querySelector<HTMLImageElement>(
      incoming ? ".pack-incoming img" : ".pack-face:not(.pack-incoming) img",
    );
    if (!photo?.naturalWidth) return;
    try {
      turn[slot] =
        packRenderer(photo, incoming ? turn.target : turn.product) ?? null;
    } catch {
      // Canvas readback may be blocked. Leave the accessible photo in place.
      turn[slot] = null;
    }
  }
  turn[slot]?.paint(turn.direction * progress);
}

function draw(turn: Turn, progress: number) {
  turn.progress = progress;
  // Show the whole back at 180 degrees. Change the flavour in a short
  // interval just after it, as the next side panel turns into view.
  const mix = Math.min(1, Math.max(0, (progress - 0.51) * 10));
  if (mix < 1) project(turn, false, progress);
  if (mix > 0) project(turn, true, progress);
  const layers = (turn.layers ??= Array.from(
    turn.surface.querySelectorAll<HTMLElement>(
      ".pack-face, .y-art, .y-next-wash",
    ),
  ));
  for (const layer of layers) {
    // Update the composited layers directly. An inherited custom property on
    // the hero would invalidate the entire tree on each pointer movement.
    const isPack = layer.classList.contains("pack-face");
    const weight = isPack ? mix : progress;
    const incoming =
      layer.classList.contains("pack-incoming") ||
      layer.classList.contains("y-next-art") ||
      layer.classList.contains("y-next-wash");
    const sameFormat =
      isPack &&
      turn.product.category === turn.target.category &&
      turn.product.size === turn.target.size;
    layer.style.opacity = String(
      incoming ? weight : sameFormat ? Math.min(1, 2 - 2 * mix) : 1 - weight,
    );
  }
}

function stop(turn: Turn) {
  cancelAnimationFrame(turn.frame);
  clearTimeout(turn.timeout);
  turn.current?.dispose();
  turn.next?.dispose();
  turn.layers?.forEach((el) => el.style.removeProperty("opacity"));
}

// Keep drag frames off React's render path. Only a change of neighbour mounts
// an image, and that same keyed image stays in place when selection catches up.
export function usePackTurn(
  product: Product,
  choices: Product[],
  select: (item: Product) => void,
) {
  const [incoming, setIncoming] = useState<Product>();
  const drag = useRef<Drag | null>(null);
  const motion = useRef<Turn | null>(null);
  const suppressClick = useRef(false);
  const index = choices.findIndex((item) => item.slug === product.slug);

  useLayoutEffect(() => {
    setIncoming(undefined);
    return () => {
      if (motion.current) stop(motion.current);
      motion.current = null;
      if (drag.current?.locked) drag.current = null;
    };
  }, [product.slug]);

  function reset() {
    if (motion.current) stop(motion.current);
    motion.current = null;
    setIncoming(undefined);
  }

  function begin(surface: HTMLElement, direction: number) {
    const previous = motion.current;
    if (previous) stop(previous);
    void preparePrint();
    const target = neighbour(choices, index, direction);
    const turn: Turn = {
      surface,
      product,
      target,
      direction,
      progress: 0,
      wanted: 0,
      frame: 0,
      ready: previous?.target.slug === target.slug && previous.ready,
      phase: "dragging",
    };
    motion.current = turn;
    setIncoming(target);
    return turn;
  }

  function settle(turn: Turn, commit: boolean) {
    cancelAnimationFrame(turn.frame);
    turn.phase = commit ? "committing" : "returning";
    clearTimeout(turn.timeout);
    // Continue to the far side even on a slow link. Wait there only if the
    // next image hasn't decoded yet. An unavailable product rolls back.
    const waiting = commit && !turn.ready;
    if (waiting)
      turn.timeout = window.setTimeout(() => settle(turn, false), 10000);
    const from = turn.progress;
    const to = waiting ? 0.5 : commit ? 1 : 0;
    const duration = (commit ? 700 : 350) * Math.sqrt(Math.abs(to - from));
    const start = performance.now();
    function animate() {
      const t = duration
        ? Math.min(1, Math.max(0, (performance.now() - start) / duration))
        : 1;
      // A nearly linear middle keeps the sides visible on a quick flick.
      const eased = commit ? t + t * t * (1 - t) : t * (2 - t);
      draw(turn, from + (to - from) * eased);
      if (t < 1) turn.frame = requestAnimationFrame(animate);
      else if (waiting) turn.frame = 0;
      else if (commit) {
        // Keep the last frame visible while a detail route is loading.
        turn.phase = "selected";
        select(turn.target);
      } else reset();
    }
    turn.frame = requestAnimationFrame(animate);
  }

  function loaded(item: Product) {
    const turn = motion.current;
    if (!turn || turn.target.slug !== item.slug || turn.ready) return;
    turn.ready = true;
    turn.layers = undefined;
    if (turn.phase === "committing") settle(turn, true);
    else if (turn.phase === "dragging") {
      cancelAnimationFrame(turn.frame);
      turn.frame = 0;
      // Ease through the gap if a slow image arrived partway through a drag.
      const from = turn.progress;
      const start = performance.now();
      function catchUp() {
        if (!turn || turn.phase !== "dragging") return;
        const t = Math.min(1, (performance.now() - start) / 110);
        draw(turn, from + (turn.wanted - from) * t);
        turn.frame = t < 1 ? requestAnimationFrame(catchUp) : 0;
      }
      if (turn.wanted - from > 0.1) catchUp();
      else draw(turn, turn.wanted);
    }
  }

  function cancel() {
    const wasDragging = drag.current?.locked;
    drag.current = null;
    if (wasDragging && motion.current) settle(motion.current, false);
  }

  function move(e: PointerEvent<HTMLElement>) {
    const point = drag.current;
    if (!point || point.id !== e.pointerId) return;
    const dx = e.clientX - point.x;
    if (!point.locked) {
      const axis = swipeAxis(dx, e.clientY - point.y);
      if (axis === "pending") return;
      if (axis === "vertical") {
        drag.current = null;
        suppressClick.current = true;
        return;
      }
      point.locked = true;
      suppressClick.current = true;
      // Don't steal a tap from a child link, or intercept native scrolling.
      if (
        e.buttons &&
        e.isTrusted &&
        !e.currentTarget.hasPointerCapture(e.pointerId)
      ) {
        e.currentTarget.setPointerCapture(e.pointerId);
      }
    }
    if (point.reduce) return;
    const direction = Math.sign(dx);
    if (direction && motion.current?.direction !== direction) {
      begin(e.currentTarget, direction);
    }
    const turn = motion.current;
    if (!turn) return;
    turn.wanted = Math.min(1, Math.abs(dx) / point.span);
    if (!turn.frame)
      turn.frame = requestAnimationFrame(() => {
        turn.frame = 0;
        draw(turn, turn.ready ? turn.wanted : Math.min(turn.wanted, 0.5));
      });
  }

  const preview = incoming?.slug !== product.slug ? incoming : undefined;
  const events = {
    "data-turning": !preview
      ? undefined
      : preview.category === product.category && preview.size === product.size
        ? "flavour"
        : "format",
    onPointerDown(e: PointerEvent<HTMLElement>) {
      if (!e.isPrimary) return cancel();
      if (e.button !== 0) return;
      suppressClick.current = false;
      if (choices.length < 2 || index < 0) return;
      const previous = motion.current;
      if (previous?.phase === "selected") return;
      if (previous?.phase === "committing" && previous.ready) {
        cancelAnimationFrame(previous.frame);
        previous.phase = "selected";
        draw(previous, 1);
        select(previous.target);
      } else if (previous) reset();
      drag.current = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        time: e.timeStamp,
        span: swipeSpan(e.currentTarget.clientWidth),
        locked: false,
        reduce: matchMedia("(prefers-reduced-motion: reduce)").matches,
      };
    },
    onPointerMove: move,
    onPointerUp(e: PointerEvent<HTMLElement>) {
      const point = drag.current;
      if (!point || point.id !== e.pointerId) return;
      move(e);
      drag.current = null;
      if (!point.locked) return;
      const dx = e.clientX - point.x;
      const commit = completesSwipe(dx, point.span, e.timeStamp - point.time);
      if (motion.current) settle(motion.current, commit);
      else if (commit) select(neighbour(choices, index, dx));
    },
    onPointerCancel: cancel,
    onLostPointerCapture(e: PointerEvent<HTMLElement>) {
      if (e.target === e.currentTarget && drag.current?.id === e.pointerId)
        cancel();
    },
    onPointerLeave(e: PointerEvent<HTMLElement>) {
      if (e.pointerType === "mouse" && !drag.current?.locked)
        drag.current = null;
    },
    onClickCapture(e: MouseEvent<HTMLElement>) {
      if (suppressClick.current && e.detail > 0) {
        suppressClick.current = false;
        e.stopPropagation();
        e.preventDefault();
      }
    },
    onDragStart(e: MouseEvent<HTMLElement>) {
      e.preventDefault();
    },
  };
  function advance(surface: HTMLElement) {
    if (choices.length < 2 || motion.current) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      select(neighbour(choices, index, -1));
    } else {
      settle(begin(surface, -1), true);
    }
  }
  return { events, incoming: preview, loaded, advance };
}

export function PackFaces({
  product,
  turn,
  alt,
  className,
  sizes,
  preload,
  fill,
}: {
  product: Product;
  turn: ReturnType<typeof usePackTurn>;
  alt: string;
  className?: string;
  sizes: string;
  preload?: boolean;
  fill?: boolean;
}) {
  return [product, turn.incoming].map(
    (item, i) =>
      item && (
        <span
          key={item.slug}
          className={i ? "pack-face pack-incoming" : "pack-face"}
          aria-hidden={i ? true : undefined}
        >
          <Image
            className={className}
            src={item.image}
            alt={i ? "" : alt}
            {...(fill ? { fill: true } : { width: 1086, height: 1448 })}
            sizes={sizes}
            {...(preload && !i
              ? { preload: true, fetchPriority: "high" as const }
              : { loading: "eager" })}
            onLoad={i ? () => turn.loaded(item) : undefined}
            draggable={false}
          />
        </span>
      ),
  );
}
