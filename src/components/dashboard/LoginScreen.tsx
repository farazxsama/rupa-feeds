import { Suspense } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, CheckCircle2, Image as ImageIcon, Inbox, PenLine, ReceiptText, Search, ShieldCheck, type LucideIcon } from "lucide-react";

const LoginForm = dynamic(() => import("@/components/admin/LoginForm"));

type Copy = {
  area: string;
  pill: string;
  headline: [string, string];
  points: { icon: LucideIcon; title: string; text: string }[];
  help: string;
};

const COPY: Record<"admin" | "billing", Copy> = {
  admin: {
    area: "Content studio",
    pill: "Website is live",
    headline: ["Your website,", "edited in minutes."],
    points: [
      { icon: PenLine, title: "Edit any page", text: "Text, images, banners and SEO, live as soon as you save." },
      { icon: Inbox, title: "Never miss a lead", text: "Contact form messages land in one inbox." },
      { icon: ShieldCheck, title: "Branch staff too", text: "Create counter logins and see billing for every branch." },
    ],
    help: "Forgot your password? Another super admin can reset it under Users & account.",
  },
  billing: {
    area: "Billing counter",
    pill: "Counter is open",
    headline: ["Simple billing for", "every Rupa Feeds branch."],
    points: [
      { icon: ReceiptText, title: "Bill in seconds", text: "Phone number, bags, payment, save, print." },
      { icon: Search, title: "Know every customer", text: "Past purchases and dues appear as you type." },
      { icon: ShieldCheck, title: "Your branch only", text: "Each counter sees and manages its own sales." },
    ],
    help: "Trouble signing in? Ask your super admin to reset your password.",
  },
};

/** Sign-in screen for /admin/login and /billing/login: light form column + charcoal showcase panel. */
export function LoginScreen({ variant }: { variant: "admin" | "billing" }) {
  const c = COPY[variant];
  const year = new Date().getFullYear();
  return (
    <main id="main" className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
      {/* ------------ form column ------------ */}
      <section className="relative flex flex-col px-6 py-8 sm:px-10 lg:px-14">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/rupa-logo.png" alt="" className="h-10 w-auto" />
            <div className="leading-tight">
              <p className="text-[14px] font-bold tracking-[0.08em] text-zinc-950">RUPA FEEDS</p>
              <p className="text-[11.5px] font-medium text-zinc-400">{c.area}</p>
            </div>
          </div>
          <a href="/" className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900">
            <ArrowLeft size={15} aria-hidden="true" /> Website
          </a>
        </header>

        <div className="flex flex-1 items-center justify-center py-12">
          <Suspense fallback={null}>
            <LoginForm variant={variant} />
          </Suspense>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-zinc-400">
          <span>© {year} Rupa Feeds</span>
          <span>{c.help}</span>
        </footer>
      </section>

      {/* ------------ showcase panel ------------ */}
      <section aria-hidden="true" className="relative hidden overflow-hidden bg-zinc-950 lg:block">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.045)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_45%,#000_30%,transparent_100%)]" />
        <div
          className={`absolute left-1/2 top-[42%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full ${
            variant === "admin" ? "bg-[radial-gradient(circle,rgba(139,92,246,0.18)_0%,rgba(139,92,246,0)_65%)]" : "bg-[radial-gradient(circle,rgba(16,185,129,0.16)_0%,rgba(16,185,129,0)_65%)]"
          }`}
        />

        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[12px] font-medium text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {c.pill}
            </p>
            <h2 className="mt-6 max-w-md text-[40px] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
              {c.headline[0]} <span className="text-zinc-400">{c.headline[1]}</span>
            </h2>
          </div>

          <div className="relative mx-auto my-10 w-full max-w-[400px]">
            <div className="absolute -inset-x-6 -bottom-6 top-6 rounded-[28px] bg-white/[0.04] ring-1 ring-white/10" />
            <div className="relative rotate-[-1.5deg] rounded-2xl bg-white p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)]">
              {variant === "admin" ? <EditorMock /> : <BillMock year={year} />}
            </div>
          </div>

          <ul className="grid gap-5 xl:grid-cols-3">
            {c.points.map((p) => (
              <li key={p.title}>
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/[0.06] ring-1 ring-white/10">
                  <p.icon size={17} className="text-zinc-200" />
                </span>
                <p className="mt-3 text-[13.5px] font-semibold text-white">{p.title}</p>
                <p className="mt-1 text-[12.5px] leading-relaxed text-zinc-400">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}

/** Illustration only (not real data). */
function BillMock({ year }: { year: number }) {
  return (
    <>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Bill</p>
          <p className="mt-0.5 text-[15px] font-bold tracking-tight text-zinc-950">RF1-{year}-00128</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
          <CheckCircle2 size={12} /> Paid · UPI
        </span>
      </div>
      <div className="mt-5 flex items-center gap-3 rounded-xl bg-zinc-50 px-3.5 py-3 ring-1 ring-zinc-100">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-zinc-900 text-[12px] font-semibold text-white">GD</span>
        <div className="leading-tight">
          <p className="text-[13.5px] font-semibold text-zinc-900">Returning customer</p>
          <p className="text-[12px] text-zinc-500">6 bills · last purchase 12 days ago</p>
        </div>
      </div>
      <ul className="mt-5 space-y-2.5 text-[13px]">
        {[
          ["Floating Feed", "10 × ₹1,450", "₹14,500"],
          ["Sinking Feed", "4 × ₹1,250", "₹5,000"],
        ].map(([n, q, a]) => (
          <li key={n} className="flex items-center justify-between gap-3">
            <span className="font-medium text-zinc-800">{n}</span>
            <span className="ml-auto tabular-nums text-zinc-400">{q}</span>
            <span className="w-20 text-right font-semibold tabular-nums text-zinc-900">{a}</span>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex items-end justify-between border-t border-dashed border-zinc-200 pt-4">
        <span className="text-[12px] font-medium text-zinc-500">14 bags</span>
        <span className="text-[24px] font-bold tabular-nums tracking-tight text-zinc-950">₹19,500</span>
      </div>
    </>
  );
}

/** Illustration only (not real data). */
function EditorMock() {
  return (
    <>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">Editing</p>
          <p className="mt-0.5 text-[15px] font-bold tracking-tight text-zinc-950">Home page</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11.5px] font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
          <CheckCircle2 size={12} /> Published
        </span>
      </div>
      <div className="mt-5 space-y-3.5">
        <div>
          <p className="mb-1 text-[11.5px] font-semibold text-zinc-500">Headline</p>
          <p className="rounded-lg border border-zinc-200 px-3 py-2 text-[13px] font-medium text-zinc-900">Best Feed, Best Growth</p>
        </div>
        <div className="flex items-center gap-3 rounded-xl bg-zinc-50 px-3 py-2.5 ring-1 ring-zinc-100">
          <span className="flex h-9 w-12 items-center justify-center rounded-md bg-gradient-to-br from-sky-200 to-emerald-200 text-zinc-600">
            <ImageIcon size={15} />
          </span>
          <div className="min-w-0 leading-tight">
            <p className="text-[12.5px] font-semibold text-zinc-900">hero-banner.jpg</p>
            <p className="text-[11.5px] text-zinc-500">Page banner · 1920 × 1080</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <span className="rounded-full bg-violet-50 px-2.5 py-1 text-[11px] font-semibold text-violet-700 ring-1 ring-inset ring-violet-600/20">SEO title ✓</span>
          <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-semibold text-sky-700 ring-1 ring-inset ring-sky-600/20">Description ✓</span>
          <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20">3 keywords</span>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between border-t border-dashed border-zinc-200 pt-4">
        <span className="text-[12px] font-medium text-zinc-500">Saved just now</span>
        <span className="rounded-lg bg-zinc-900 px-3 py-1.5 text-[12px] font-semibold text-white">Save changes</span>
      </div>
    </>
  );
}
