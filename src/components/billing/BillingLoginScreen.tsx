import { Suspense } from "react";
import dynamic from "next/dynamic";
import { ArrowLeft, CheckCircle2, ReceiptText, Search, ShieldCheck } from "lucide-react";

const LoginForm = dynamic(() => import("@/components/admin/LoginForm"));

const POINTS = [
  { icon: ReceiptText, title: "Bill in seconds", text: "Phone number, bags, payment, save, print." },
  { icon: Search, title: "Know every customer", text: "Past purchases and dues appear as you type." },
  { icon: ShieldCheck, title: "Your branch only", text: "Each counter sees and manages its own sales." },
];

/** /billing/login — light form column + charcoal showcase panel with an illustrative bill. */
export function BillingLoginScreen() {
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
              <p className="text-[11.5px] font-medium text-zinc-400">Billing counter</p>
            </div>
          </div>
          <a href="/" className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[13px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900">
            <ArrowLeft size={15} aria-hidden="true" /> Website
          </a>
        </header>

        <div className="flex flex-1 items-center justify-center py-12">
          <Suspense fallback={null}>
            <LoginForm variant="billing" />
          </Suspense>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-zinc-400">
          <span>© {year} Rupa Feeds</span>
          <span>Trouble signing in? Ask your super admin to reset your password.</span>
        </footer>
      </section>

      {/* ------------ showcase panel ------------ */}
      <section aria-hidden="true" className="relative hidden overflow-hidden bg-zinc-950 lg:block">
        {/* subtle grid + glow */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.045)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_45%,#000_30%,transparent_100%)]" />
        <div className="absolute left-1/2 top-[42%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.16)_0%,rgba(16,185,129,0)_65%)]" />

        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[12px] font-medium text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Counter is open
            </p>
            <h2 className="mt-6 max-w-md text-[40px] font-semibold leading-[1.08] tracking-[-0.03em] text-white">
              Simple billing for <span className="text-zinc-400">every Rupa Feeds branch.</span>
            </h2>
          </div>

          {/* illustrative bill (not real data) */}
          <div className="relative mx-auto my-10 w-full max-w-[400px]">
            <div className="absolute -inset-x-6 -bottom-6 top-6 rounded-[28px] bg-white/[0.04] ring-1 ring-white/10" />
            <div className="relative rotate-[-1.5deg] rounded-2xl bg-white p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,0.7)]">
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
            </div>
          </div>

          <ul className="grid gap-5 xl:grid-cols-3">
            {POINTS.map((p) => (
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
