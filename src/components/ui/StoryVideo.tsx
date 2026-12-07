"use client";

import { useEffect, useRef } from "react";
import { BEATS, STORY_VIDEO } from "@/config/story";
import { story, beatLocal, beatGlobal } from "@/lib/storyStore";

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Video time (s) for the current story progress: each beat plays its own segment. */
function storyTime(): number {
  const p = story.progress;
  for (const b of BEATS) {
    const [s, e] = story.ranges[b.id];
    if (p < e || b === BEATS[BEATS.length - 1]) {
      const [t0, t1] = STORY_VIDEO.segments[b.id];
      return t0 + (t1 - t0) * beatLocal(b.id, Math.max(p, s));
    }
  }
  return 0;
}

/**
 * The homepage story visual: one scroll-scrubbed video pinned behind the
 * story cards.
 *
 * - `story.progress` (already eased by the GSAP scrub) is mapped through the
 *   per-beat segments in STORY_VIDEO to `currentTime`, so the video plays
 *   forward / backward with the scroll. No React state on the per-frame path.
 * - The file is downloaded whole into a blob URL, so seeks never wait on a
 *   network range request (the poster frame shows until it arrives).
 * - `handoff` (3D available): over STORY_VIDEO.handoff in the dive beat the
 *   underwater footage blurs, scales and fades out, revealing the 3D pond,
 *   whose camera is underwater at that point. `onCoverChange(true)` while the
 *   video fully hides the canvas, so the 3D render loop can pause.
 * - No handoff (no WebGL): the video holds its last frame and fades to
 *   pond-950 over the brand beat to meet the next section.
 */
export function StoryVideo({
  handoff,
  onCoverChange,
}: {
  handoff: boolean;
  onCoverChange?: (covered: boolean) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const outroRef = useRef<HTMLDivElement>(null);
  const handoffRef = useRef(handoff);
  handoffRef.current = handoff;
  const coverCb = useRef(onCoverChange);
  coverCb.current = onCoverChange;

  // Load the right file once, as a blob for instant seeking.
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const url = mobile ? STORY_VIDEO.srcMobile : STORY_VIDEO.src;
    const ctrl = new AbortController();
    let objectUrl: string | null = null;

    const prime = () => {
      // iOS Safari only paints seeked frames after the element has played once.
      v.play().then(() => v.pause()).catch(() => {});
    };
    v.addEventListener("loadeddata", prime, { once: true });

    fetch(url, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        v.src = objectUrl;
      })
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        console.warn("StoryVideo: falling back to streamed source", err);
        v.src = url;
      });

    return () => {
      ctrl.abort();
      v.removeEventListener("loadeddata", prime);
      v.removeAttribute("src");
      v.load();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  // Per-frame scrub + handoff / outro.
  useEffect(() => {
    let raf = 0;
    let lastKey = "";
    let covered: boolean | null = null;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const v = videoRef.current;
      const outro = outroRef.current;
      const wrap = wrapRef.current;
      if (!v || !outro || !wrap || !story.inView) return;

      // Scrub. Skip while a seek is in flight so requests never pile up.
      const dur = v.duration;
      if (dur && Number.isFinite(dur) && v.readyState >= 1 && !v.seeking) {
        const t = Math.min(storyTime(), dur - 0.04);
        if (Math.abs(v.currentTime - t) > 0.012) v.currentTime = t;
      }

      const [h0, h1] = STORY_VIDEO.handoff;
      const dive = beatLocal("dive");
      const f = handoffRef.current ? smooth(h0, h1, dive) : 0;
      const o = handoffRef.current ? 0 : smooth(STORY_VIDEO.outroFadeStart, 1, beatLocal("brand"));
      const key = `${f.toFixed(3)}|${o.toFixed(3)}`;
      if (key !== lastKey) {
        lastKey = key;
        outro.style.opacity = String(o);
        wrap.style.opacity = String(1 - f);
        wrap.style.visibility = f >= 0.999 ? "hidden" : "visible";
        v.style.transform = f > 0 ? `scale(${1 + 0.08 * f})` : "";
        v.style.filter = f > 0 ? `blur(${(f * 10).toFixed(1)}px) brightness(${1 + 0.25 * f})` : "";
      }

      const nowCovered = handoffRef.current && story.progress < beatGlobal("dive", h0) - 0.01;
      if (nowCovered !== covered) {
        covered = nowCovered;
        coverCb.current?.(nowCovered);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={wrapRef} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden bg-pond-950">
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover will-change-transform"
        poster={STORY_VIDEO.poster}
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        tabIndex={-1}
      />
      <div ref={outroRef} className="absolute inset-0 bg-pond-950 opacity-0" />
    </div>
  );
}
