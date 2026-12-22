"use client";

import { useCallback, useState, type ReactNode } from "react";

// Native lazy loading can fetch several screens ahead on slow connections.
// Each media group has its own sized parent, observed once across the page.
const waiting = new Map<Element, () => void>();
const observers = new Map<number, IntersectionObserver>();

export default function NearMedia({
  children,
  margin = 480,
}: {
  children: ReactNode;
  margin?: number;
}) {
  const [ready, setReady] = useState(false);
  const watch = useCallback(
    (node: HTMLElement | null) => {
      const box = node?.parentElement;
      if (!box) return;
      if (typeof IntersectionObserver === "undefined") {
        setReady(true);
        return;
      }
      let observer = observers.get(margin);
      if (!observer) {
        observer = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting) waiting.get(entry.target)?.();
            }
          },
          { rootMargin: margin + "px 0px" },
        );
        observers.set(margin, observer);
      }
      waiting.set(box, () => setReady(true));
      observer.observe(box);
      return () => {
        observer?.unobserve(box);
        waiting.delete(box);
      };
    },
    [margin],
  );

  // Preserve real images and alt text in the server HTML and without JS.
  return ready ? children : <noscript ref={watch}>{children}</noscript>;
}
