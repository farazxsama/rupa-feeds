import { Phone } from "lucide-react";
import type { Settings } from "@/content/types";
import { SOCIAL_ICONS } from "./socialIcons";

/**
 * Floating Call (bottom-left) and WhatsApp (bottom-right) buttons on every
 * public page. Numbers / visibility: admin → Site settings → Floating contact buttons.
 */
const base =
  "fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-40 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-[0_12px_28px_-8px_rgba(2,2,60,0.55)] transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-8px_rgba(2,2,60,0.6)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/80 sm:bottom-6 sm:h-[3.75rem] sm:w-[3.75rem]";

export function FloatingContact({ floating, brand }: { floating: Settings["floating"]; brand: string }) {
  const tel = floating.tel.replace(/[^\d+]/g, "");
  return (
    <>
      {floating.showCall && tel && (
        <a href={`tel:${tel}`} aria-label={`Call ${brand}`} title="Call us" className={`${base} left-5 bg-[#0504aa] hover:bg-[#04048f] sm:left-6`}>
          <Phone size={24} strokeWidth={2} fill="currentColor" aria-hidden="true" />
        </a>
      )}
      {floating.showWhatsapp && floating.whatsapp && (
        <a
          href={floating.whatsapp}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Chat with ${brand} on WhatsApp`}
          title="Chat on WhatsApp"
          className={`${base} right-5 bg-[#25D366] hover:bg-[#1ebe5a] sm:right-6`}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d={SOCIAL_ICONS.WhatsApp.path} />
          </svg>
        </a>
      )}
    </>
  );
}
