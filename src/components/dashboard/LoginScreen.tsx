import { Suspense } from "react";
import dynamic from "next/dynamic";
import { BarChart3, ReceiptText, ShieldCheck } from "lucide-react";

const LoginForm = dynamic(() => import("@/components/admin/LoginForm"));

const COPY = {
  admin: {
    kicker: "Content studio",
    title: "Manage the Rupa Feeds website",
    points: [
      { icon: ShieldCheck, text: "Pages, products, branches and SEO in one place" },
      { icon: BarChart3, text: "Messages from the contact form" },
      { icon: ReceiptText, text: "Billing for every branch (super admin)" },
    ],
  },
  billing: {
    kicker: "Billing counter",
    title: "Fast billing for every branch",
    points: [
      { icon: ReceiptText, text: "Create and print bills in seconds" },
      { icon: ShieldCheck, text: "Find repeat customers by name or phone" },
      { icon: BarChart3, text: "Today's sales and balances at a glance" },
    ],
  },
};

/** Split sign-in screen: brand panel + form. Shared by /admin/login and /billing/login. */
export function LoginScreen({ variant }: { variant: "admin" | "billing" }) {
  const c = COPY[variant];
  return (
    <main id="main" className="grid min-h-screen bg-[#F5F6FA] lg:grid-cols-[1.05fr_1fr]">
      <section
        aria-hidden="true"
        className="relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between"
        style={{ background: "radial-gradient(90% 70% at 0% 0%, #2423d6 0%, transparent 60%), linear-gradient(160deg, #05058c 0%, #030360 55%, #02023f 100%)" }}
      >
        <div className="pointer-events-none absolute -right-40 -top-40 h-[30rem] w-[30rem] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-20 -top-20 h-[22rem] w-[22rem] rounded-full border border-white/10" />
        <div className="relative flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/rupa-logo.png" alt="" className="h-12 w-auto" />
          <div className="leading-tight">
            <p className="font-display text-lg font-bold tracking-[0.14em]">RUPA FEEDS</p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">Best Feed, Best Growth</p>
          </div>
        </div>
        <div className="relative max-w-md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-300">{c.kicker}</p>
          <h2 className="mt-3 font-display text-4xl font-bold leading-[1.1] tracking-[-0.02em]">{c.title}</h2>
          <ul className="mt-8 space-y-4">
            {c.points.map((p) => (
              <li key={p.text} className="flex items-center gap-3 text-[15px] text-white/80">
                <span className="flex h-9 w-9 flex-none items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                  <p.icon size={17} className="text-gold-300" />
                </span>
                {p.text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/40">© {new Date().getFullYear()} Rupa Feeds</p>
      </section>
      <section className="flex items-center justify-center px-4 py-12 sm:px-8">
        <Suspense fallback={null}>
          <LoginForm variant={variant} />
        </Suspense>
      </section>
    </main>
  );
}
