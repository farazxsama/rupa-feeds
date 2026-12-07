import type { Link, Settings } from "@/content/types";
import { SocialLinks } from "@/components/ui/SocialLinks";
import { ArrowRight, ArrowUp, Mail, Phone } from "lucide-react";

/** mailto: / tel: link for a footer contact entry, when the label says what it is. */
function contactHref(label: string, value: string): string | undefined {
  const l = label.toLowerCase();
  if (l.includes("mail")) return `mailto:${value}`;
  if (l.includes("phone") || l.includes("call")) return `tel:${value.replace(/[^\d+]/g, "")}`;
  return undefined;
}

function ContactIcon({ label }: { label: string }) {
  const Icon = label.toLowerCase().includes("mail") ? Mail : Phone;
  return <Icon size={16} strokeWidth={1.8} aria-hidden="true" />;
}

const linkCls =
  "group inline-flex items-center gap-2 text-[15px] text-white/70 transition-colors duration-200 hover:text-white focus-visible:outline-none focus-visible:text-white";

function ColumnTitle({ children }: { children: string }) {
  return <h2 className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-300">{children}</h2>;
}

export function Footer({ settings: site, productLinks }: { settings: Settings; productLinks: Link[] }) {
  return (
    <footer className="relative overflow-hidden bg-pond-950 text-white">
      {/* glow + gold hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(60% 80% at 0% 0%, rgba(5,4,170,0.55) 0%, transparent 70%), radial-gradient(45% 60% at 100% 100%, rgba(47,46,224,0.25) 0%, transparent 70%)",
        }}
      />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-400/70 to-transparent" />

      <div className="relative mx-auto grid max-w-site gap-10 px-4 pb-8 pt-14 sm:px-6 md:grid-cols-2 sm:pt-16 lg:grid-cols-[1.5fr_1fr_1fr_1.2fr] lg:px-8">
        <div>
          <a href="/" className="inline-flex items-center gap-3" aria-label={`${site.brand} home`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {site.logoImage && <img src={site.logoImage} alt="" className="h-12 w-auto" />}
            <span className="font-display text-[22px] font-semibold tracking-[0.08em] text-white">{site.wordmark}</span>
          </a>
          {site.footer.tagline && <p className="mt-6 max-w-xs text-[15px] leading-relaxed text-white/65">{site.footer.tagline}</p>}
          <SocialLinks socials={site.socials} />
        </div>

        <nav aria-label="Footer — company">
          <ColumnTitle>Company</ColumnTitle>
          <ul className="mt-6 space-y-3">
            {site.nav.map((l) => (
              <li key={l.label}>
                <a href={l.href} className={linkCls}>
                  <span className="h-px w-0 bg-gold-300 transition-all duration-300 group-hover:w-3" aria-hidden="true" />
                  {l.label}
                </a>
              </li>
            ))}
            <li>
              <a href={site.navCta.href} className={linkCls}>
                <span className="h-px w-0 bg-gold-300 transition-all duration-300 group-hover:w-3" aria-hidden="true" />
                {site.navCta.label}
              </a>
            </li>
          </ul>
        </nav>

        <nav aria-label="Footer — products">
          <ColumnTitle>Products</ColumnTitle>
          <ul className="mt-6 space-y-3">
            {productLinks.map((p) => (
              <li key={p.href}>
                <a href={p.href} className={linkCls}>
                  <span className="h-px w-0 bg-gold-300 transition-all duration-300 group-hover:w-3" aria-hidden="true" />
                  {p.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <ColumnTitle>Get in touch</ColumnTitle>
          <ul className="mt-6 space-y-3">
            {site.footer.contacts.map((c) => {
              const href = contactHref(c.label, c.value);
              const inner = (
                <>
                  <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-gold-300 transition-colors duration-200 group-hover:border-gold-300/60">
                    <ContactIcon label={c.label} />
                  </span>
                  <span>
                    <span className="block text-[11px] uppercase tracking-[0.2em] text-white/40">{c.label}</span>
                    <span className="block break-all">{c.value}</span>
                  </span>
                </>
              );
              return (
                <li key={`${c.label}-${c.value}`}>
                  {href ? (
                    <a href={href} className={`${linkCls} gap-3`}>
                      {inner}
                    </a>
                  ) : (
                    <span className={`${linkCls} gap-3`}>{inner}</span>
                  )}
                </li>
              );
            })}
          </ul>
          <a href={site.navCta.href} className="btn-gold mt-8 px-6">
            {site.navCta.label} <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* oversized watermark wordmark */}
      <p
        aria-hidden="true"
        className="pointer-events-none relative -mb-[0.16em] select-none whitespace-nowrap text-center font-display text-[15vw] font-bold leading-none tracking-[-0.04em] text-transparent lg:text-[9.5rem]"
        style={{ WebkitTextStroke: "1px rgba(255,255,255,0.1)", backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.09), transparent 90%)", WebkitBackgroundClip: "text", backgroundClip: "text" }}
      >
        {site.wordmark}
      </p>

      <div className="relative border-t border-white/10 bg-pond-950/60 backdrop-blur">
        <div className="mx-auto flex max-w-site flex-col items-center justify-between gap-3 px-20 py-5 text-center text-sm text-white/55 sm:flex-row sm:px-24 sm:text-left">
          <p>
            © {new Date().getFullYear()} {site.brand}. {site.footer.note}
          </p>
          <a href="#main" className="inline-flex items-center gap-2 transition-colors hover:text-gold-300">
            Back to top
            <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center rounded-full border border-white/15">
              <ArrowUp size={14} />
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
