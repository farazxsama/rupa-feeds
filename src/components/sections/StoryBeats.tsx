import type { CSSProperties, ReactNode } from "react";
import { BEATS, type BeatId } from "@/config/story";
import type { HomeContent, Product } from "@/content/types";
import { ProductInfo } from "@/components/ui/ProductInfo";

/**
 * Story beat sections. Each is a tall scroll "track" whose content panel is
 * sticky-centred; GSAP fades the panel in/out (see useStoryScroll). Heights
 * come from config/story.ts so copy and camera timing can be tuned separately.
 */
function Beat({ id, children, className = "", label }: { id: BeatId; children: ReactNode; className?: string; label: string }) {
  const b = BEATS.find((x) => x.id === id)!;
  return (
    <section
      id={`story-${id}`}
      data-beat={id}
      aria-label={label}
      className="relative h-[var(--beat-m)] md:h-[var(--beat-d)]"
      style={{ "--beat-d": `${b.vh}vh`, "--beat-m": `${b.mobileVh}vh` } as CSSProperties}
    >
      <div className={`sticky top-0 flex h-[100vh] w-full px-4 pb-6 pt-20 sm:px-6 lg:px-12 ${className}`}>{children}</div>
    </section>
  );
}

export function HeroSection({ scrollHint }: { scrollHint: string }) {
  // The headline and CTAs live in <HeroIntro/> (pinned layer) so they fade
  // with the opening image; this beat only keeps the scroll length + hint.
  return (
    <Beat id="hero" label="Introduction" className="items-end justify-center pb-8">
      <div data-panel className="pointer-events-none">
        <p className="hidden flex-col items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.3em] text-white/75 md:flex">
          {scrollHint}
          <span className="animate-scroll-hint inline-block h-10 w-px bg-gradient-to-b from-gold-300 to-transparent" aria-hidden="true" />
        </p>
      </div>
    </Beat>
  );
}

/** Features the floating product; without one the beat keeps its scroll length only. */
export function FloatingFeedSection({ product }: { product: Product | null }) {
  return (
    <Beat id="floating" label="Floating feed" className="items-end md:items-center">
      {product && (
        <div data-panel className="pointer-events-auto mx-auto w-full max-w-site">
          <ProductInfo product={product} index={1} />
        </div>
      )}
    </Beat>
  );
}

export function UnderwaterTransition({ dive }: { dive: HomeContent["dive"] }) {
  return (
    <Beat id="dive" label="Diving below the surface" className="items-center justify-center">
      <div data-panel className="glass-panel pointer-events-auto max-w-xl p-6 text-center text-white sm:p-8">
        {dive.eyebrow && <p className="eyebrow text-pond-300">{dive.eyebrow}</p>}
        <p className="mt-4 font-display text-2xl font-medium leading-snug sm:text-3xl">{dive.body}</p>
      </div>
    </Beat>
  );
}

export function SinkingFeedSection() {
  return (
    // no text panel: the section only keeps its scroll length so the camera
    // timing of the underwater scene is unchanged
    <Beat id="sinking" label="Underwater" className="items-end md:items-center">
      {null}
    </Beat>
  );
}

export function PolycultureFeedSection() {
  return (
    // no text panel (see SinkingFeedSection)
    <Beat id="polyculture" label="Pond bottom" className="items-end md:items-center">
      {null}
    </Beat>
  );
}

export function BrandReturnSection({ brand }: { brand: HomeContent["brandReturn"] }) {
  return (
    <Beat id="brand" label="Rupa Feeds" className="items-center justify-center">
      <div data-panel className="pointer-events-auto max-w-3xl text-center text-white">
        {brand.kicker && <p className="font-display text-sm font-semibold tracking-brand text-white/85">{brand.kicker}</p>}
        <h2 className="mt-5 font-display text-4xl font-medium leading-tight text-shadow-soft sm:text-6xl">{brand.title}</h2>
        {brand.body && <p className="mx-auto mt-5 max-w-md text-base text-white/85 text-shadow-soft sm:text-lg">{brand.body}</p>}
      </div>
    </Beat>
  );
}
