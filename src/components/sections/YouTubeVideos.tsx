import { videos as defaults, type YouTubeVideo } from "@/config/videos";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Play } from "lucide-react";

/**
 * Responsive grid of YouTube embeds. Plain HTML only — independent of the 3D
 * story. Content defaults to config/videos.ts; every prop can override it.
 */
type Props = {
  title?: string;
  subtitle?: string;
  videos?: YouTubeVideo[];
};

/** Any YouTube link → privacy-enhanced embed URL, or null if unrecognised. */
function toEmbedUrl(url: string): string | null {
  const m = url.trim().match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([\w-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}?rel=0` : null;
}

const wrap = "mx-auto max-w-site px-4 sm:px-6 lg:px-8";

export function YouTubeVideos({ title = defaults.title, subtitle = defaults.subtitle, videos = defaults.items }: Props) {
  if (videos.length === 0) return null;
  return (
    <section aria-labelledby="videos-title" className="relative overflow-hidden bg-pond-950 py-14 sm:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(55% 60% at 50% 0%, rgba(47,46,224,0.45) 0%, transparent 70%), radial-gradient(40% 40% at 100% 100%, rgba(216,181,101,0.12) 0%, transparent 70%)",
        }}
      />
      <div className={`relative ${wrap}`}>
        {/* subtitle intentionally not shown (it was commented out before the restyle) */}
        <SectionHeading id="videos-title" kicker="In the field" title={title} tone="dark" />
        <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {videos.map((v, i) => {
            const src = toEmbedUrl(v.url);
            return (
              <li key={`${i}-${v.url}`} className={videos.length % 2 === 1 && i === videos.length - 1 ? "sm:col-span-2 lg:col-span-1" : undefined}>
                <figure className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] bg-white/[0.04] p-2 ring-1 ring-white/10 backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:bg-white/[0.07] hover:ring-gold-300/50">
                  <div className="relative aspect-video w-full overflow-hidden rounded-[1.35rem] bg-pond-900">
                    {src ? (
                      <iframe
                        src={src}
                        title={v.title}
                        loading="lazy"
                        allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allowFullScreen
                        className="absolute inset-0 h-full w-full"
                      />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center text-sm text-white/60">Video coming soon</div>
                    )}
                  </div>
                  <figcaption className="flex items-center gap-3 px-4 py-4">
                    <span aria-hidden="true" className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-gold-400/15 text-gold-300">
                      <Play size={14} fill="currentColor" />
                    </span>
                    <span className="font-semibold text-white">{v.title}</span>
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
