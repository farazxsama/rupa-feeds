import { SectionHeading } from "@/components/ui/SectionHeading";
import type { Certification, Item, SectionsContent } from "@/content/types";

/**
 * Certifications — auto-scrolling strip of certificate cards. Headings:
 * admin → Shared sections; badges: admin → Certifications. The
 * `cert-marquee` keyframes live in app/globals.css.
 */
const wrap = "mx-auto max-w-site px-4 sm:px-6 lg:px-8";

export function Certifications({ heading, items }: { heading: SectionsContent["certifications"]; items: Item<Certification>[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="cert-title" className="relative bg-white py-12 sm:py-16">
      <div className={wrap}>
        <SectionHeading id="cert-title" kicker={heading.kicker} title={heading.title} body={heading.body || undefined} />
        {/* continuous right-to-left loop: the track holds two identical copies and
            slides by exactly one copy (-50%), so the restart is seamless. Each copy
            repeats the certificates twice so it is always wider than the screen. */}
        <div className="edge-fade group mt-9 overflow-hidden py-3 motion-reduce:overflow-x-auto">
          <div className="flex w-max animate-[cert-marquee_48s_linear_infinite] group-hover:[animation-play-state:paused] motion-reduce:animate-none">
            {[0, 1].map((copy) => (
              <ul key={copy} aria-hidden={copy === 1 ? true : undefined} className="flex">
                {[...items, ...items].map((c, i) => (
                  <li
                    key={`${c.id}-${i}`}
                    aria-hidden={copy === 0 && i >= items.length ? true : undefined}
                    className="w-[calc((100vw-2rem-1rem)/2+1rem)] flex-none pr-4 sm:w-[calc((min(100vw,80rem)-3rem-1.5rem)/2+1.5rem)] sm:pr-6 lg:w-[calc((min(100vw,80rem)-4rem-4.5rem)/4+1.5rem)]"
                  >
                    <div className="flex h-full flex-col items-center rounded-[1.75rem] border border-pond-100 bg-gradient-to-b from-white to-pond-100/40 p-7 text-center shadow-[0_24px_50px_-36px_rgba(2,2,80,0.5)] transition duration-300 hover:-translate-y-1 hover:border-gold-300">
                      <div className="rounded-full bg-gradient-to-br from-gold-200 via-gold-400 to-gold-600 p-[3px] shadow-[0_12px_30px_-14px_rgba(158,122,46,0.8)]">
                      <div className="h-24 w-24 overflow-hidden rounded-full bg-white p-1.5 sm:h-28 sm:w-28">
                        {c.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={c.image} alt={`${c.name} certificate`} className="h-full w-full rounded-full object-contain" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center border-2 border-dashed border-pond-300 bg-pond-100 text-[10px] font-semibold uppercase tracking-[0.16em] text-pond-700" style={{ borderRadius: "9999px" }}>
                            Logo
                          </div>
                        )}
                      </div>
                      </div>
                      <h3 className="mt-6 font-display text-lg font-semibold text-pond-950">{c.name}</h3>
                      {c.detail && <p className="mt-1 text-sm leading-snug text-ink/60">{c.detail}</p>}
                    </div>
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
