import type { Settings } from "@/content/types";
import { SOCIAL_ICONS } from "./socialIcons";

/** Footer social icons. Links are edited in the admin: Site settings → Social media links. */
export function SocialLinks({ socials }: { socials: Settings["socials"] }) {
  if (socials.length === 0) return null;
  return (
    <ul className="mt-7 flex flex-wrap items-center gap-2.5" aria-label="Social media">
      {socials.map((l) => {
        const icon = SOCIAL_ICONS[l.platform];
        if (!icon) return null;
        return (
          <li key={`${l.platform}-${l.url}`}>
            <a
              href={l.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={l.platform}
              title={l.platform}
              className={`flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/80 transition duration-300 hover:-translate-y-0.5 hover:border-gold-300/60 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300 ${icon.hover}`}
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="h-[18px] w-[18px]">
                <path d={icon.path} />
              </svg>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
