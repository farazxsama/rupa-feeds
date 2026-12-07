import { SectionHeading } from "@/components/ui/SectionHeading";
import { MapPin, Quote, Star } from "lucide-react";
import type { Item, SectionsContent, Testimonial } from "@/content/types";

/**
 * "What Our Customers Say" — one animated component shared by every page
 * (via PreFooterSections): the review cards scroll continuously left → right.
 * Reviews: admin → Testimonials; heading: admin → Shared sections.
 */
function Stars({ count }: { count: number }) {
  const n = Math.max(1, Math.min(5, Math.round(count) || 5));
  return (
    <div className="flex gap-0.5 text-gold-500" aria-label={`${n} out of 5 stars`} role="img">
      {[0, 1, 2, 3, 4].map((i) => (
        <Star key={i} size={16} fill={i < n ? "currentColor" : "none"} stroke="currentColor" strokeWidth={i < n ? 0 : 1.5} aria-hidden="true" />
      ))}
    </div>
  );
}

const wrap = "mx-auto max-w-site px-4 sm:px-6 lg:px-8";

export function Testimonials({ heading, items }: { heading: SectionsContent["testimonials"]; items: Item<Testimonial>[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="reviews-title" className="relative bg-gradient-to-b from-white via-pond-100/50 to-pond-100 pb-14 pt-12 sm:pb-16 sm:pt-16">
      <div className={wrap}>
        <SectionHeading id="reviews-title" kicker={heading.kicker} title={heading.title} />
        {/* same technique as the About page certificates: two identical copies on one
           track, slid by exactly one copy with the shared cert-marquee keyframes —
           played in reverse, so the cards travel left → right; pauses on hover */}
        <div className="edge-fade group/marquee -mb-16 mt-4 overflow-hidden pb-16 pt-6 motion-reduce:overflow-x-auto">
          <div className="flex w-max animate-[cert-marquee_60s_linear_infinite_reverse] group-hover/marquee:[animation-play-state:paused] motion-reduce:animate-none">
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1 ? true : undefined} className="flex">
                {items.map((t) => (
                  <li
                    key={t.id}
                    className="w-[calc(100vw-2rem+1.5rem)] flex-none pr-6 sm:w-[calc(100vw-3rem+1.5rem)] md:w-[calc((min(100vw,80rem)-3rem-1.5rem)/2+1.5rem)] lg:w-[calc((min(100vw,80rem)-4rem-3rem)/3+1.5rem)]"
                  >
                    <figure className="group relative flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-white bg-white/90 p-7 shadow-[0_30px_60px_-40px_rgba(2,2,80,0.45)] backdrop-blur transition duration-300 hover:-translate-y-1.5 hover:border-gold-300 hover:shadow-[0_40px_70px_-36px_rgba(2,2,80,0.55)] sm:p-8">
                      <span aria-hidden="true" className="absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                      <div className="flex items-center justify-between">
                        <span aria-hidden="true" className="flex h-11 w-11 items-center justify-center text-gold-400">
                          <Quote size={34} fill="currentColor" strokeWidth={0} />
                        </span>
                        <Stars count={t.stars} />
                      </div>
                      <blockquote className="mt-5 flex-1 text-[15px] leading-relaxed text-ink/75">{t.quote}</blockquote>
                      <figcaption className="mt-7 flex items-center gap-3 border-t border-pond-100 pt-5">
                        <span
                          className="flex h-12 w-12 flex-none items-center justify-center rounded-full font-display text-lg font-semibold text-white ring-2 ring-gold-300 ring-offset-2"
                          style={{ background: "linear-gradient(140deg, #0504aa 0%, #020250 100%)" }}
                          aria-hidden="true"
                        >
                          {t.name.charAt(0).toUpperCase()}
                        </span>
                        <span>
                          <span className="block font-semibold text-pond-950">{t.name}</span>
                          {t.place && (
                            <span className="mt-0.5 flex items-center gap-1 text-sm text-ink/60">
                              <MapPin size={13} aria-hidden="true" />
                              {t.place}
                            </span>
                          )}
                        </span>
                      </figcaption>
                    </figure>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
