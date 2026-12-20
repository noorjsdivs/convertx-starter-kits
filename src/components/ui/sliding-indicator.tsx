"use client";

import { useLayoutEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * A highlight that glides to whichever element inside its parent matches
 * `selector` (the active tab, segment or nav link).
 *
 * - Measures with offset* (no layout thrash on scroll) and re-measures when an
 *   item's state attribute changes or the container resizes.
 * - Moves with a CSS transform transition, so it costs one composite per
 *   switch and nothing while idle. The first placement doesn't animate.
 * - Render it as a direct child of the container. The container must be
 *   `relative`; items sit above it with `relative z-[1]`.
 * - It measures its own `parentElement` rather than taking a ref: a child's
 *   layout effect runs before the parent element's ref is attached, so a
 *   passed-in ref is still empty on first mount.
 */
export function SlidingIndicator({
  selector,
  className,
}: {
  selector: string;
  className?: string;
}) {
  const self = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [animate, setAnimate] = useState(false);

  useLayoutEffect(() => {
    const container = self.current?.parentElement;
    if (!container) return;
    let frame = 0;
    const measure = () => {
      const el = container.querySelector<HTMLElement>(selector);
      setBox((prev) => {
        if (!el) return null;
        const next = {
          x: el.offsetLeft,
          y: el.offsetTop,
          width: el.offsetWidth,
          height: el.offsetHeight,
        };
        return prev &&
          prev.x === next.x &&
          prev.y === next.y &&
          prev.width === next.width &&
          prev.height === next.height
          ? prev
          : next;
      });
    };
    measure();
    // Enable transitions only after the first placement has painted.
    frame = requestAnimationFrame(() => setAnimate(true));

    const mutations = new MutationObserver(measure);
    mutations.observe(container, {
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state", "aria-current", "aria-selected"],
    });
    // Every webview ConvertX runs in has ResizeObserver; test DOMs may not.
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    resize?.observe(container);
    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      resize?.disconnect();
    };
  }, [selector]);

  return (
    <span
      ref={self}
      aria-hidden
      className={cn(
        "pointer-events-none absolute top-0 left-0 z-0",
        !box && "hidden",
        animate &&
          "transition-[transform,width,height] duration-300 ease-(--ease-snappy) motion-reduce:transition-none",
        className,
      )}
      style={
        box
          ? {
              transform: `translate3d(${box.x}px, ${box.y}px, 0)`,
              width: box.width,
              height: box.height,
            }
          : undefined
      }
    />
  );
}
