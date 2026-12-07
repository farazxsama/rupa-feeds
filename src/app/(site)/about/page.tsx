import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  FlaskConical,
  Handshake,
  HeartPulse,
  Image as ImageIcon,
  Layers,
  Leaf,
  Lightbulb,
  MapPin,
  Shield,
  ShieldCheck,
  Target,
  TrendingUp,
  Trophy,
  Users,
  type LucideIcon,
} from "lucide-react";
import { PreFooterSections } from "@/components/sections/PreFooterSections";
import { SOCIAL_ICONS } from "@/components/ui/socialIcons";
import { getDoc } from "@/lib/content";
import type { AboutContent, SocialPlatform } from "@/content/types";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getDoc("about");
  return { title: seo.title, description: seo.description || undefined };
}

/** ABOUT US — all copy from admin → About page; social links from Site settings. */


/** Real image when a path is configured, otherwise a clearly-labelled placeholder block. */
function Picture({ src, label, className = "" }: { src: string; label: string; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={label} className={`h-full w-full object-cover ${className}`} />;
  }
  return (
    <div
      role="img"
      aria-label={`${label} (placeholder)`}
      className={`flex h-full w-full flex-col items-center justify-center gap-3 text-white/80 ${className}`}
      style={{ background: "linear-gradient(140deg, #0504aa 0%, #030378 55%, #020250 100%)" }}
    >
      <ImageIcon size={40} strokeWidth={1.3} aria-hidden="true" />
      <span className="eyebrow">{label} · placeholder</span>
    </div>
  );
}

const VALUE_ICONS: Record<AboutContent["values"]["items"][number]["icon"], LucideIcon> = {
  trophy: Trophy,
  handshake: Handshake,
  bulb: Lightbulb,
  leaf: Leaf,
  shield: Shield,
  users: Users,
};

function ValueIcon({ name }: { name: keyof typeof VALUE_ICONS }) {
  const Icon = VALUE_ICONS[name] ?? Trophy;
  return <Icon size={32} strokeWidth={1.6} aria-hidden="true" />;
}

/** One icon per "Why farmers choose" point, by position. */
function WhyIcon({ index }: { index: number }) {
  // quality, balanced nutrition, feed conversion, immunity, dealer network, sustainability
  const icons = [ShieldCheck, FlaskConical, TrendingUp, HeartPulse, Users, Leaf];
  const Icon = icons[index % icons.length];
  return <Icon size={24} strokeWidth={1.6} aria-hidden="true" />;
}

function SocialIcon({ platform }: { platform: SocialPlatform }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={SOCIAL_ICONS[platform].path} />
    </svg>
  );
}

const wrap = "mx-auto max-w-site px-4 sm:px-6 lg:px-8";

export default async function AboutPage() {
  const [about, settings] = await Promise.all([getDoc("about"), getDoc("settings")]);
  const { intro, why, values, social, quickLinks } = about;
  const linkIcons = [Layers, MapPin, Users, Leaf];

  return (
    <main id="main" className="bg-white">
        {/* Hero: full-screen background video only */}
        <section aria-label="About Rupa Feeds" className="relative h-screen w-full overflow-hidden">
          <video
            src={about.heroVideo}
            poster={about.heroPoster || undefined}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </section>

        {/* About + why farmers choose us */}
        <section aria-labelledby="intro-title" className="py-20 sm:py-28">
          <div className={`${wrap} grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:items-start lg:gap-16`}>
            <div>
              <p className="eyebrow text-pond-500">{intro.eyebrow}</p>
              <h2 id="intro-title" className="mt-4 font-display text-4xl font-medium leading-tight text-ink sm:text-5xl">
                {intro.title}
              </h2>
              <div className="mt-7 space-y-5 text-base leading-relaxed text-black sm:text-[17px]">
                {intro.paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </div>
            <div className="lg:sticky lg:top-24">
              <div className="aspect-[4/3] overflow-hidden rounded-3xl shadow-[0_30px_60px_-40px_rgba(14,26,23,0.5)]">
                <Picture src={intro.image} label={intro.imageLabel} />
              </div>
            </div>
          </div>

          <div className={`${wrap} mt-16 sm:mt-20`}>
            <div className="overflow-hidden rounded-3xl border border-ink/10 bg-blue-100 shadow-[0_30px_60px_-45px_rgba(14,26,23,0.45)]">
              <div className="p-7 sm:p-10">
                {why.kicker && <p className="eyebrow text-pond-500">{why.kicker}</p>}
                <h3 className="mt-3 font-display text-2xl font-medium text-ink sm:text-3xl">{why.title}</h3>
                <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {why.points.map((p, i) => (
                    <li
                      key={i}
                      className="group flex items-start gap-4 rounded-2xl border border-ink/10 bg-white p-5 transition duration-200 hover:-translate-y-0.5"
                    >
                      <span
                        className="flex h-12 w-12 flex-none items-center justify-center rounded-xl text-white shadow-[0_10px_20px_-10px_rgba(2,2,80,0.7)]"
                        style={{ background: "linear-gradient(140deg, #2f2ee0 0%, #030378 100%)" }}
                        aria-hidden="true"
                      >
                        <WhyIcon index={i} />
                      </span>
                      <span className="pt-1 text-[15px] font-medium leading-relaxed text-ink/85">{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div
                className="grid gap-6 px-7 py-8 text-white sm:px-10 sm:py-10 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-12"
                style={{ background: "radial-gradient(120% 160% at 0% 0%, #0504aa 0%, #030378 55%, #020250 100%)" }}
              >
                <p className="leading-relaxed text-white/80">{why.closing}</p>
                <p className="flex gap-4 font-display text-xl font-medium leading-snug sm:text-2xl">
                  <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-white/10 text-pond-300" aria-hidden="true">
                    <Target size={22} strokeWidth={1.7} />
                  </span>
                  <span>{why.motto}</span>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Products + Branches navigation cards */}
        <section
          aria-label="Products and branches"
          className="relative overflow-hidden bg-pond-950"
          style={{ background: "radial-gradient(90% 120% at 50% 0%, #030378 0%, #020250 60%)" }}
        >
          {/* soft light pools behind the cards */}
          <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-pond-500/20 blur-3xl" />
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 bottom-0 h-72 w-72 rounded-full bg-pond-300/20 blur-3xl" />
          <div className={`${wrap} relative grid gap-6 py-20 sm:py-24 md:grid-cols-2`}>
            {quickLinks.map((item, i) => {
              const Icon = linkIcons[i % linkIcons.length];
              return (
              <Link
                key={`${item.title}-${i}`}
                href={item.href}
                className="glass-panel group relative flex flex-col justify-between overflow-hidden p-8 transition duration-300 hover:-translate-y-1.5 hover:border-white/30 hover:shadow-[0_24px_50px_-15px_rgba(0,0,0,0.8)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-pond-950 sm:p-10"
              >
                <div>
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-1"
                    style={{ background: i === 0 ? "linear-gradient(90deg, #c9c8fb, #5b5af0)" : "linear-gradient(90deg, #a8a7f7, #2f2ee0)" }}
                  />
                  <span aria-hidden="true" className="pointer-events-none absolute -right-2 -top-6 select-none font-display text-[9rem] font-semibold leading-none text-white/[0.05] transition-transform duration-300 group-hover:scale-105">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span
                    aria-hidden="true"
                    className="relative flex h-16 w-16 items-center justify-center rounded-2xl shadow-[0_16px_30px_-14px_rgba(0,0,0,0.7)] transition-transform duration-300 group-hover:scale-105"
                    style={{
                      background: i === 0 ? "linear-gradient(140deg, #c9c8fb 0%, #5b5af0 100%)" : "linear-gradient(140deg, #a8a7f7 0%, #2f2ee0 100%)",
                      color: "#020250",
                    }}
                  >
                    <Icon size={30} strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <p className="eyebrow relative mt-7 text-pond-300">{String(i + 1).padStart(2, "0")}</p>
                  <h2 className="relative mt-3 font-display text-3xl font-medium text-white transition-colors group-hover:text-pond-100 sm:text-4xl">
                    {item.title}
                  </h2>
                  <p className="relative mt-4 text-base leading-relaxed text-white/85 sm:text-lg">{item.body}</p>
                </div>

                <div className="relative mt-8 flex items-center gap-2 text-sm font-semibold tracking-wide text-pond-300 transition-colors group-hover:text-white">
                  <span>{item.cta}</span>
                  <ArrowRight size={18} strokeWidth={2} className="transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
                </div>
              </Link>
              );
            })}
          </div>
        </section>

        {/* Core values */}
        <section aria-labelledby="values-title" className="py-20 sm:py-28">
          <div className={wrap}>
            <h2 id="values-title" className="text-center font-display text-4xl font-medium text-ink sm:text-5xl">
              {values.title}
            </h2>
            <span aria-hidden="true" className="mx-auto mt-5 block h-1 w-16 rounded-full" style={{ background: "linear-gradient(90deg, #2f2ee0, #5b5af0)" }} />
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {values.items.map((v, i) => {
                const tone = [
                  "linear-gradient(140deg, #c9c8fb 0%, #5b5af0 100%)",
                  "linear-gradient(140deg, #2f2ee0 0%, #030378 100%)",
                  "linear-gradient(140deg, #a8a7f7 0%, #2f2ee0 100%)",
                ][i % 3];
                return (
                  <article
                    key={`${v.title}-${i}`}
                    className="group relative overflow-hidden rounded-3xl border border-ink/10 bg-white p-8 text-center shadow-[0_30px_60px_-45px_rgba(14,26,23,0.45)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_36px_60px_-36px_rgba(2,2,80,0.5)] sm:p-10"
                  >
                    <span aria-hidden="true" className="pointer-events-none absolute right-4 -top-4 select-none font-display text-[7rem] font-semibold leading-none text-pond-900/[0.05]">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span
                      className="relative mx-auto flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-2xl shadow-[0_16px_28px_-14px_rgba(2,2,80,0.6)] ring-8 ring-pond-100/60"
                      style={{ background: tone, color: i === 1 ? "#ffffff" : "#020250" }}
                    >
                      <ValueIcon name={v.icon} />
                    </span>
                    <h3 className="relative mt-7 font-display text-2xl font-medium text-ink">{v.title}</h3>
                    <p className="relative mt-3 text-[15px] leading-relaxed text-black">{v.body}</p>
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-1 origin-left scale-x-0 transition-transform duration-300 group-hover:scale-x-100"
                      style={{ background: tone }}
                    />
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* CSR / social */}
        {settings.socials.length > 0 && (
        <section aria-labelledby="csr-title" className="bg-white py-16 sm:py-20">
          <div className={`${wrap} text-center`}>
            <h2 id="csr-title" className="font-display text-3xl font-medium text-pond-900 sm:text-4xl">
              {social.title}
            </h2>
            {social.body && <p className="mx-auto mt-4 max-w-xl text-black">{social.body}</p>}
            <ul className="mt-8 flex flex-wrap justify-center gap-4">
              {settings.socials.map((l) => (
                <li key={`${l.platform}-${l.url}`}>
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={l.platform}
                    title={l.platform}
                    style={{ background: SOCIAL_ICONS[l.platform].background }}
                    className="flex h-14 w-14 items-center justify-center rounded-full text-white shadow-[0_10px_24px_-10px_rgba(2,2,80,0.55)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_16px_30px_-12px_rgba(2,2,80,0.6)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pond-500 focus-visible:ring-offset-2"
                  >
                    <SocialIcon platform={l.platform} />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
        )}

        <PreFooterSections background="bg-blue-100" />
    </main>
  );
}
