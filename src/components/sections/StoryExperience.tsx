"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useStoryScroll } from "@/hooks/useStoryScroll";
import { useExperienceMode } from "@/hooks/useExperienceMode";
import { story } from "@/lib/storyStore";
import { DiveOverlay } from "@/components/ui/StoryOverlays";
import { StoryVideo } from "@/components/ui/StoryVideo";
import { HeroIntro } from "@/components/ui/HeroIntro";
import type { HomeContent, Product } from "@/content/types";
import {
  HeroSection,
  FloatingFeedSection,
  UnderwaterTransition,
  SinkingFeedSection,
  PolycultureFeedSection,
  BrandReturnSection,
} from "./StoryBeats";

// The 3D bundle (three + r3f + drei) is code-split and only fetched on the
// client after first paint.
const PondScene = dynamic(() => import("@/components/3d/PondScene"), { ssr: false });

/**
 * HOMEPAGE STORY
 * hero → floating → dive play as a scroll-scrubbed video (StoryVideo); late
 * in the dive the underwater footage dissolves into the 3D pond (camera
 * already underwater), which carries sinking → polyculture → brand. Without
 * WebGL (or with reduced motion) the video alone carries the whole story.
 */
export function StoryExperience({ home, storyProduct }: { home: HomeContent; storyProduct: Product | null }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { mode, quality, reducedMotion, disable3D } = useExperienceMode();
  const [ready, setReady] = useState(false);
  const [inView, setInView] = useState(true);
  // True while the video fully covers the canvas: the 3D loop can pause, but
  // only once the scene has compiled so the reveal never hitches.
  const [videoCovers, setVideoCovers] = useState(true);

  useStoryScroll(containerRef, reducedMotion);

  // Pause scrubbing and the WebGL render loop once the story is scrolled past.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      setInView(e.isIntersecting);
      story.inView = e.isIntersecting;
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const use3D = mode === "3d" && !!quality;

  return (
    <div ref={containerRef} id="story" className="relative bg-pond-950">
      {/* Visual layer: pinned for the whole story */}
      <div className="sticky top-0 h-[100vh] w-full overflow-hidden">
        {use3D && (
          <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
            <PondScene
              quality={quality}
              active={inView && (!videoCovers || !ready)}
              onReady={onReady}
              onContextLost={disable3D}
            />
          </div>
        )}
        {use3D && <DiveOverlay />}
        <StoryVideo handoff={use3D} onCoverChange={setVideoCovers} />
        {/* cinematic vignette + bottom scrim for card legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(120% 90% at 50% 45%, transparent 55%, rgba(4,16,28,0.45) 100%), linear-gradient(0deg, rgba(4,16,28,0.45) 0%, transparent 35%)",
          }}
        />
        <HeroIntro hero={home.hero} />
        {use3D && !ready && !videoCovers && (
          <p className="absolute bottom-6 left-1/2 -translate-x-1/2 text-xs uppercase tracking-[0.25em] text-white/70" role="status">
            Preparing the pond…
          </p>
        )}
      </div>

      {/* Story content layer (scrolls over the pinned visual) */}
      <div className="pointer-events-none relative -mt-[100vh]">
        <HeroSection scrollHint={home.hero.scrollHint} />
        <FloatingFeedSection product={storyProduct} />
        <UnderwaterTransition dive={home.dive} />
        <SinkingFeedSection />
        <PolycultureFeedSection />
        <BrandReturnSection brand={home.brandReturn} />
      </div>
    </div>
  );
}
