import type { ReactNode } from "react";

type Crumb = { label: string; href?: string };

/**
 * Half-screen banner at the top of every page except the homepage. Background
 * is a photo (or a muted looping video) from the admin under a brand-blue
 * gradient, so the text stays readable whatever image is chosen.
 */
export function PageBanner({
  id,
  image,
  video,
  poster,
  eyebrow,
  title,
  body,
  crumbs,
  children,
  overlap = false,
}: {
  /** id of the <h1>, for aria-labelledby */
  id: string;
  image?: string;
  video?: string;
  poster?: string;
  eyebrow?: string;
  title: string;
  body?: string;
  crumbs: Crumb[];
  children?: ReactNode;
  /** Extra bottom space when the next section overlaps the banner (negative margin). */
  overlap?: boolean;
}) {
  return (
    <section aria-labelledby={id} className="relative isolate flex min-h-[max(26rem,50svh)] items-end overflow-hidden bg-pond-950 pt-16 text-white">
      {video ? (
        <video
          src={video}
          poster={poster || image || undefined}
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          aria-hidden="true"
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
      ) : image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" aria-hidden="true" fetchPriority="high" className="absolute inset-0 -z-20 h-full w-full object-cover" />
      ) : null}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10"
        style={{
          background:
            "linear-gradient(90deg, rgba(2,2,80,0.92) 0%, rgba(3,3,120,0.72) 45%, rgba(3,3,120,0.25) 100%), linear-gradient(0deg, rgba(2,2,60,0.75) 0%, rgba(2,2,60,0) 55%)",
        }}
      />
      <div className={`relative mx-auto w-full max-w-site px-4 pt-10 sm:px-6 lg:px-8 ${overlap ? "pb-24 sm:pb-28" : "pb-12 sm:pb-14 lg:pb-16"}`}>
        <nav aria-label="Breadcrumb" className="text-sm text-white/70">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {crumbs.map((c, i) => (
              <li key={`${c.label}-${i}`} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true">/</span>}
                {c.href ? (
                  <a href={c.href} className="transition-colors hover:text-white">
                    {c.label}
                  </a>
                ) : (
                  <span aria-current="page" className="text-white">
                    {c.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        {eyebrow && <p className="eyebrow mt-6 text-gold-300">{eyebrow}</p>}
        <h1 id={id} className="mt-3 max-w-4xl font-display text-[2.4rem] font-semibold leading-[1.06] sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        {body && <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">{body}</p>}
        {children && <div className="mt-8">{children}</div>}
      </div>
    </section>
  );
}
