import type { HomeContent } from "@/content/types";
import { ArrowRight } from "lucide-react";

/** Concentric ripples, like a pellet landing on still water. */
function Ripples({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} aria-hidden="true" fill="none">
      {[60, 105, 150, 195].map((r, i) => (
        <circle key={r} cx="200" cy="200" r={r} stroke="currentColor" strokeOpacity={0.5 - i * 0.1} strokeWidth="1" />
      ))}
    </svg>
  );
}

export function FinalCTA({ cta: c }: { cta: HomeContent["finalCta"] }) {
  const bag = c.image;
  return (
    <section aria-labelledby="cta-title" className="bg-white px-4 pb-6 pt-2 sm:px-6 sm:pb-8 lg:px-8">
      <div
        className="relative mx-auto max-w-site overflow-hidden rounded-[2.25rem] shadow-[0_50px_100px_-50px_rgba(2,2,80,0.8)]"
        style={{ background: "radial-gradient(110% 130% at 85% 10%, #2f2ee0 0%, #0504aa 35%, #030378 70%, #020250 100%)" }}
      >
        {/* decoration */}
        <Ripples className="pointer-events-none absolute -right-24 -top-24 h-[34rem] w-[34rem] text-white/30" />
        <Ripples className="pointer-events-none absolute -bottom-40 -left-32 h-[26rem] w-[26rem] text-gold-300/40" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[2.25rem] ring-1 ring-inset ring-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-12 top-0 h-px bg-gradient-to-r from-transparent via-gold-300/70 to-transparent" />

        <div className="relative grid items-center gap-10 px-6 py-12 sm:px-12 sm:py-14 lg:grid-cols-[1.35fr_1fr] lg:px-16 lg:py-14">
          <div className="text-center lg:text-left">
            {c.kicker && <p className="kicker kicker-center text-gold-300 lg:[&::after]:hidden">{c.kicker}</p>}
            <h2 id="cta-title" className="mt-5 font-display text-3xl font-semibold leading-[1.1] tracking-[-0.02em] text-white sm:text-5xl">
              {c.title}
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg lg:mx-0">{c.body}</p>
            <div className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start">
              <a href={c.primary.href} className="btn-gold px-7">
                {c.primary.label} <ArrowRight size={16} aria-hidden="true" />
              </a>
              {c.secondary.label && c.secondary.href && (
                <a href={c.secondary.href} className="btn-ghost px-7 backdrop-blur-sm">
                  {c.secondary.label}
                </a>
              )}
            </div>
          </div>

          {bag && (
            <div className="relative mx-auto hidden h-72 w-72 lg:block">
              <div aria-hidden="true" className="absolute inset-6 rounded-full bg-gold-300/20 blur-3xl" />
              <div aria-hidden="true" className="absolute inset-0 rounded-full border border-white/15" />
              <div aria-hidden="true" className="absolute inset-8 rounded-full border border-white/10" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bag}
                alt=""
                loading="lazy"
                className="relative h-full w-full rotate-[-6deg] object-contain drop-shadow-[0_30px_40px_rgba(0,0,0,0.45)] transition-transform duration-700 hover:rotate-0 hover:scale-105"
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
