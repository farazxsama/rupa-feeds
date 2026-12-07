"use client";

import { useEffect, useRef } from "react";
import { HERO_INTRO } from "@/config/story";
import type { HomeContent } from "@/content/types";
import { story, beatLocal } from "@/lib/storyStore";
import { ArrowRight } from "lucide-react";

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Opening frame of the homepage: a still + headline layered over the story
 * video. Scrolling into the hero zooms, blurs and fades it away (HERO_INTRO.fade),
 * so the scroll-scrubbed video underneath takes over. Styles are written in a
 * rAF loop from `story.progress`; no React state on the per-frame path.
 */
export function HeroIntro({ hero: h }: { hero: HomeContent["hero"] }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    let last = -1;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const root = rootRef.current;
      const img = imgRef.current;
      const copy = copyRef.current;
      if (!root || !img || !copy || !story.inView) return;
      const [a, b] = HERO_INTRO.fade;
      const f = smooth(a, b, beatLocal("hero"));
      if (Math.abs(f - last) < 0.001) return;
      last = f;
      root.style.opacity = String(1 - smooth(0.25, 1, f));
      root.style.visibility = f >= 0.999 ? "hidden" : "visible";
      root.style.pointerEvents = f > 0.4 ? "none" : "";
      img.style.transform = `scale(${1 + 0.14 * f})`;
      img.style.filter = f > 0.001 ? `blur(${(f * 10).toFixed(1)}px) brightness(${1 + 0.15 * f})` : "";
      // headline lifts away a little faster than the image
      const c = smooth(0, 0.6, f);
      copy.style.opacity = String(1 - c);
      copy.style.transform = `translateY(${(-40 * c).toFixed(1)}px)`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={rootRef} className="absolute inset-0 z-[1] overflow-hidden bg-pond-950">
      <div ref={imgRef} className="absolute inset-0 will-change-transform">
        <picture>
          {h.imageMobile && <source media="(max-width: 767px)" srcSet={h.imageMobile} />}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={h.image}
            alt=""
            fetchPriority="high"
            className="absolute inset-0 h-full w-full animate-hero-drift object-cover object-[68%_50%] md:object-center"
          />
        </picture>
      </div>

      {/* brand-tinted grade: navy from the left for the copy, soft floor at the bottom */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, rgba(2,2,80,0.88) 0%, rgba(2,2,80,0.6) 32%, rgba(2,2,80,0.1) 62%, transparent 80%), linear-gradient(0deg, rgba(2,2,80,0.75) 0%, transparent 40%)",
        }}
      />
      <div aria-hidden="true" className="absolute inset-0 md:hidden" style={{ background: "linear-gradient(0deg, rgba(2,2,80,0.92) 0%, rgba(2,2,80,0.5) 45%, transparent 75%)" }} />

      <div ref={copyRef} className="relative flex h-full items-end pb-24 pt-24 will-change-transform md:items-center md:pb-10">
        <div className="mx-auto w-full max-w-site px-4 sm:px-6 lg:px-12">
          <div className="max-w-2xl text-white">
            {h.eyebrow && <p className="kicker text-gold-300">{h.eyebrow}</p>}
            <h1 className="mt-5 font-display text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.025em] sm:text-6xl lg:text-7xl">
              {h.title}
            </h1>
            {h.body && <p className="mt-6 max-w-lg text-base leading-relaxed text-white/80 sm:text-lg">{h.body}</p>}
            <div className="mt-9 flex flex-wrap gap-3">
              <a href={h.primaryCta.href} className="btn-gold px-7">
                {h.primaryCta.label} <ArrowRight size={16} aria-hidden="true" />
              </a>
              {h.secondaryCta.label && h.secondaryCta.href && (
                <a href={h.secondaryCta.href} className="btn-ghost px-7 backdrop-blur-sm">
                  {h.secondaryCta.label}
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
