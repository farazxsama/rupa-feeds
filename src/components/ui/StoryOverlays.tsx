"use client";

import { useEffect, useRef } from "react";
import { story } from "@/lib/storyStore";

/** rAF helper that only runs while mounted. */
function useRaf(cb: () => void) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    let id = 0;
    const loop = () => {
      ref.current();
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, []);
}

/**
 * The moment the lens crosses the waterline: a brief green-teal wash with a
 * soft blur, peaking at y = 0. Driven by the real camera height.
 */
export function DiveOverlay() {
  const el = useRef<HTMLDivElement>(null);
  useRaf(() => {
    if (!el.current) return;
    const y = story.cameraY;
    const o = Math.exp(-((y / 0.32) ** 2)) * 0.55;
    el.current.style.opacity = o.toFixed(3);
    el.current.style.backdropFilter = o > 0.02 ? `blur(${(o * 5).toFixed(1)}px)` : "none";
  });
  return (
    <div
      ref={el}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 opacity-0"
      style={{ background: "linear-gradient(180deg, rgba(210,230,240,0.35) 0%, rgba(34,128,160,0.6) 55%, rgba(12,60,90,0.7) 100%)" }}
    />
  );
}
