import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Clock, Mail, MapPin, Network, Phone, type LucideIcon } from "lucide-react";
import { PreFooterSections } from "@/components/sections/PreFooterSections";
import { ContactForm } from "@/components/sections/ContactForm";
import { getDoc } from "@/lib/content";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getDoc("contact");
  return { title: seo.title, description: seo.description || undefined };
}

/** CONTACT — all details from admin → Contact page; submissions land in admin → Inquiries. */

const wrap = "mx-auto max-w-site px-4 sm:px-6 lg:px-8";
const blueTile = { background: "linear-gradient(140deg, #2f2ee0 0%, #030378 100%)" };

function LineIcon({ icon: Icon }: { icon: LucideIcon }) {
  return <Icon size={24} strokeWidth={1.6} aria-hidden="true" />;
}
const ICON = { pin: MapPin, mail: Mail, phone: Phone, network: Network, clock: Clock } satisfies Record<string, LucideIcon>;

function InfoCard({ icon, title, children }: { icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <div className="flex h-full gap-4 rounded-3xl border border-ink/10 bg-white p-6 shadow-[0_30px_60px_-45px_rgba(14,26,23,0.45)] transition duration-200 hover:-translate-y-1 hover:border-pond-300">
      <span className="flex h-12 w-12 flex-none items-center justify-center rounded-xl text-white shadow-[0_10px_20px_-10px_rgba(2,2,80,0.7)]" style={blueTile}>
        <LineIcon icon={icon} />
      </span>
      <div className="min-w-0">
        <h3 className="font-display text-lg font-medium text-ink">{title}</h3>
        <div className="mt-2 space-y-1 text-[15px] leading-relaxed text-black">{children}</div>
      </div>
    </div>
  );
}

const linkCls = "break-words font-medium text-pond-900 underline-offset-4 hover:text-pond-700 hover:underline";

export default async function ContactPage() {
  const { hero, address, emails, phones, form, dealers, hours, map } = await getDoc("contact");

  return (
      <main id="main" className="bg-mist">
        {/* 1. Hero */}
        <section
          aria-labelledby="contact-title"
          className="relative overflow-hidden pt-16 text-white"
          style={{ background: "radial-gradient(120% 140% at 15% 0%, #0504aa 0%, #030378 50%, #020250 100%)" }}
        >
          <div aria-hidden="true" className="pointer-events-none absolute -right-32 top-0 h-96 w-96 rounded-full bg-pond-300/15 blur-3xl" />
          <div className={`${wrap} relative pb-24 pt-16 sm:pb-28 sm:pt-20`}>
            <nav aria-label="Breadcrumb" className="text-sm text-white/65">
              <a href="/" className="hover:text-white">
                Home
              </a>
              <span className="mx-2" aria-hidden="true">
                /
              </span>
              <span aria-current="page" className="text-white">
                Contact
              </span>
            </nav>
            <p className="eyebrow mt-8 text-pond-300">{hero.eyebrow}</p>
            <h1 id="contact-title" className="mt-4 font-display text-[2.75rem] font-semibold leading-[1.04] sm:text-6xl lg:text-7xl">
              {hero.title}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">{hero.body}</p>
          </div>
        </section>

        {/* 2. Contact information */}
        <section aria-label="Contact information" className="relative -mt-10 pb-6 sm:-mt-12">
          <ul className={`${wrap} grid gap-5 md:grid-cols-3`}>
            <li>
              <InfoCard icon={ICON.pin} title={address.title}>
                <address className="not-italic">
                  {address.lines.map((l, i) => (
                    <span key={i} className="block">
                      {l}
                    </span>
                  ))}
                </address>
              </InfoCard>
            </li>
            <li>
              <InfoCard icon={ICON.mail} title="Email Us">
                {emails.map((e) => (
                  <a key={e} href={`mailto:${e}`} className={`block ${linkCls}`}>
                    {e}
                  </a>
                ))}
              </InfoCard>
            </li>
            <li>
              <InfoCard icon={ICON.phone} title="Call Us">
                {phones.map((p) => (
                  <a key={`${p.tel}-${p.label}`} href={`tel:${p.tel.replace(/[^\d+]/g, "")}`} className={`block ${linkCls}`}>
                    {p.label}
                  </a>
                ))}
              </InfoCard>
            </li>
          </ul>
        </section>

        {/* 3. Form  +  4. Dealer network  +  5. Business hours */}
        <section className="py-16 sm:py-20">
          <div className={`${wrap} grid gap-8 lg:grid-cols-[1.5fr_1fr] lg:items-start`}>
            <div className="rounded-3xl border border-ink/10 bg-white p-6 shadow-[0_30px_60px_-45px_rgba(14,26,23,0.45)] sm:p-10">
              {form.kicker && <p className="eyebrow text-pond-500">{form.kicker}</p>}
              <h2 id="contact-form-title" className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">
                {form.title}
              </h2>
              <p className="mt-3 text-black">{form.body}</p>
              <div className="mt-8">
                <ContactForm form={form} />
              </div>
            </div>

            <div className="grid gap-6">
              <section
                aria-labelledby="dealers-title"
                className="relative overflow-hidden rounded-3xl p-7 text-white sm:p-8"
                style={{ background: "radial-gradient(120% 140% at 0% 0%, #0504aa 0%, #030378 55%, #020250 100%)" }}
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-xl" style={{ background: "linear-gradient(140deg, #c9c8fb 0%, #5b5af0 100%)", color: "#020250" }}>
                  <LineIcon icon={ICON.network} />
                </span>
                <h2 id="dealers-title" className="mt-5 font-display text-2xl font-medium">
                  {dealers.title}
                </h2>
                <p className="mt-3 leading-relaxed text-white/85">{dealers.body}</p>
              </section>

              <section aria-labelledby="hours-title" className="rounded-3xl border border-ink/10 bg-white p-7 shadow-[0_30px_60px_-45px_rgba(14,26,23,0.45)] sm:p-8">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl text-white" style={blueTile}>
                  <LineIcon icon={ICON.clock} />
                </span>
                <h2 id="hours-title" className="mt-5 font-display text-2xl font-medium text-ink">
                  {hours.title}
                </h2>
                <dl className="mt-4">
                  {hours.rows.map((r) => (
                    <div key={`${r.days}-${r.time}`} className="flex items-baseline justify-between gap-4 border-b border-ink/10 py-3 last:border-0 last:pb-0">
                      <dt className="text-[15px] text-black">{r.days}</dt>
                      <dd className="text-right text-[15px] font-semibold text-ink">{r.time}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>
          </div>
        </section>

        {/* 6. Location */}
        <section aria-labelledby="map-title" className="bg-white py-16 sm:py-24">
          <div className={wrap}>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                {map.kicker && <p className="eyebrow text-pond-500">{map.kicker}</p>}
                <h2 id="map-title" className="mt-3 font-display text-3xl font-medium text-ink sm:text-4xl">
                  {map.title}
                </h2>
              </div>
              <address className="text-[15px] not-italic leading-relaxed text-black sm:text-right">
                {address.lines.map((l, i) => (
                  <span key={i} className="block">
                    {l}
                  </span>
                ))}
              </address>
            </div>
            {map.embedSrc && (
              <div className="mt-8 overflow-hidden rounded-3xl border border-ink/10 shadow-[0_30px_60px_-45px_rgba(14,26,23,0.45)]">
                <iframe
                  src={map.embedSrc}
                  title={`Map: ${map.title}`}
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  className="block h-[340px] w-full border-0 sm:h-[440px]"
                />
              </div>
            )}
          </div>
        </section>
        <PreFooterSections />
      </main>
  );
}
