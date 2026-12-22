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
import {
  completesSwipe,
  neighbour,
  swipeAxis,
  swipeSpan,
  swipePose,
  type SwipeLayer,
} from "./packSwipe";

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
  layers?: { element: HTMLElement; kind: SwipeLayer }[];
  travel: number;
  animations?: Animation[];
  target: Product;
  direction: number;
  progress: number;
  wanted: number;
  ready: boolean;
  frame: number;
  phase: "dragging" | "returning" | "committing" | "selected";
  timeout?: number;
};

// Read geometry once at the start of a gesture. Only the photo wrappers
// move, so the image's existing scroll, hover and zoom styles stay intact.
function layers(turn: Turn) {
  if (turn.layers) return turn.layers;
  const plate = turn.surface.querySelector<HTMLElement>(".pack-face");
  if (plate && !turn.travel) {
    const width = Math.min(plate.clientWidth, plate.clientHeight * 0.75);
    turn.travel = width * 0.76;
  }
  turn.layers = [];
  const roles = {
    ".pack-face:not(.pack-incoming)": "out",
    ".pack-incoming": "in",
    ".pack-splash": "splash",
    ".y-art:not(.y-next-art)": "art",
    ".y-next-art": "nextArt",
    ".y-next-wash": "wash",
  } as const;
  for (const [selector, kind] of Object.entries(roles)) {
    const element = turn.surface.querySelector<HTMLElement>(selector);
    if (element) turn.layers.push({ element, kind });
  }
  return turn.layers;
}

function draw(turn: Turn, progress: number) {
  turn.progress = progress;
  for (const { element, kind } of layers(turn)) {
    const pose = swipePose(kind, progress, turn.direction, turn.travel);
    element.style.opacity = String(pose.opacity);
    if (pose.transform) element.style.transform = pose.transform;
  }
}

function stop(turn: Turn) {
  cancelAnimationFrame(turn.frame);
  clearTimeout(turn.timeout);
  turn.animations?.forEach((animation) => animation.cancel());
  turn.layers?.forEach(({ element }) => {
    element.style.removeProperty("opacity");
    element.style.removeProperty("transform");
  });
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
    const target = neighbour(choices, index, direction);
    const turn: Turn = {
      surface,
      travel: 0,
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
    // A slow connection must never leave an empty slot. While loading,
    // the original photo stays visible, just off centre under the finger.
    if (commit && !turn.ready) {
      turn.timeout = window.setTimeout(() => settle(turn, false), 10000);
      return;
    }

    const from = turn.progress;
    const to = commit ? 1 : 0;
    const remaining = Math.abs(to - from);
    const finish = () => {
      if (motion.current !== turn) return;
      if (!commit) return reset();
      // Leave the next photo in place if a detail route is still loading.
      turn.phase = "selected";
      draw(turn, 1);
      turn.animations?.forEach((animation) => animation.cancel());
      select(turn.target);
    };
    if (remaining < 0.005 || !turn.surface.animate) return finish();

    // Release runs on the browser's compositor. The keyframes describe the
    // same path as the drag, starting exactly where the finger let go.
    const timing: KeyframeAnimationOptions = {
      duration: (commit ? 420 : 265) * Math.sqrt(remaining),
      easing: !commit
        ? "ease-out"
        : from === 0
          ? "cubic-bezier(.32,0,.25,1)"
          : "cubic-bezier(.22,.62,.28,1)",
      fill: "forwards",
    };
    turn.animations = layers(turn).map(({ element, kind }) => {
      const frames = Array.from({ length: 13 }, (_, i) =>
        swipePose(
          kind,
          from + ((to - from) * i) / 12,
          turn.direction,
          turn.travel,
        ),
      );
      return element.animate(frames, timing);
    });
    const primary = turn.animations[0];
    if (!primary) return finish();
    primary.onfinish = finish;
  }

  function loaded(item: Product) {
    const turn = motion.current;
    if (!turn || turn.target.slug !== item.slug || turn.ready) return;
    if (turn.phase === "returning") return;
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

  function failed(item: Product) {
    const turn = motion.current;
    if (
      !turn ||
      turn.target.slug !== item.slug ||
      turn.ready ||
      turn.phase === "returning"
    )
      return;
    drag.current = null;
    settle(turn, false);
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
        draw(turn, turn.ready ? turn.wanted : Math.min(turn.wanted, 0.15));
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
        stop(previous);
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
  return { events, incoming: preview, loaded, failed, advance };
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
  return (
    <>
      {turn.incoming && (
        <svg
          aria-hidden="true"
          className="pack-splash"
          viewBox="0 0 320 90"
          fill="white"
        >
          <path d="M14 54C65 76 181 83 260 30Q287 11 283 23C270 57 109 105 14 54Z" />
          <path d="M94 80Q176 84 220 61Q182 86 94 80ZM271 44Q288 23 294 33Q296 39 271 44Z" />
          <circle cx="301" cy="18" r="5" />
          <circle cx="310" cy="30" r="2.5" />
          <circle cx="46" cy="53" r="3" />
        </svg>
      )}
      {[product, turn.incoming].map(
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
                onError={i ? () => turn.failed(item) : undefined}
                draggable={false}
              />
            </span>
          ),
      )}
    </>
  );
}
