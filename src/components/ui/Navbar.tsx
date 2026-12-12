"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import type { Link, Settings } from "@/content/types";

type NavItem = Link & { children?: Link[] };

/**
 * Solid brand-blue header. Menu items come from the admin (Site settings →
 * Main menu); the item linking to /products gets a dropdown of every product.
 */
export function Navbar({
  settings,
  productLinks,
}: {
  settings: Pick<Settings, "brand" | "wordmark" | "headerTagline" | "logoImage" | "nav" | "navCta">;
  productLinks: Link[];
}) {
  const site = settings;
  const pathname = usePathname();
  const nav: NavItem[] = site.nav.map((l) => (l.href === "/products" && productLinks.length ? { ...l, children: productLinks } : l));
  const isCurrent = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const solid = scrolled || open;

  const contactCls = solid
    ? "bg-white text-[#0504aa] hover:bg-white/90 focus-visible:ring-white focus-visible:ring-offset-[#0504aa]"
    : "bg-white text-[#0504aa] hover:bg-white/90 focus-visible:ring-white focus-visible:ring-offset-[#0504aa]";

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-500 ${solid ? "border-white/10 bg-[#0504aa]" : "border-white/10 bg-[#0504aa]"
        }`}
    >
      {/* soft top scrim keeps links readable over the hero while the bar is transparent */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-b from-black/25 to-transparent transition-opacity duration-500 ${solid ? "opacity-0" : "opacity-0"
          }`}
      />
      <nav className="relative mx-auto flex h-16 max-w-site items-center justify-between gap-4 px-4 sm:px-6 lg:px-8" aria-label="Main">
        <a
          href="/"
          className="flex flex-none items-center gap-3 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          aria-label={site.brand}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {site.logoImage && <img src={site.logoImage} alt="" className="h-12 w-auto" />}
          <span className="flex flex-col leading-none sm:flex-row sm:items-center sm:gap-3.5">
            <span className="font-display text-xl font-semibold uppercase tracking-normal text-white sm:text-2xl">{site.wordmark}</span>
            {site.headerTagline && (
              <>
                <span aria-hidden="true" className="hidden h-6 w-px bg-white/20 lg:block" />
                {/* same see-through treatment as the oversized footer wordmark, tuned to stay legible at this size */}
                <span
                  className="mt-1 whitespace-nowrap font-display text-[10.5px] font-bold uppercase tracking-[0.14em] text-transparent sm:mt-0 sm:hidden lg:inline xl:text-[13px]"
                  style={{
                    backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.35) 100%)",
                    WebkitBackgroundClip: "text",
                    backgroundClip: "text",
                    WebkitTextStroke: "0.5px rgba(255,255,255,0.25)",
                  }}
                >
                  {site.headerTagline}
                </span>
              </>
            )}
          </span>
        </a>

        <ul className="ml-auto mr-4 hidden items-center gap-8 whitespace-nowrap md:flex md:gap-5 lg:gap-8">
          {nav.map((l) => (
            <li key={`${l.label}-${l.href}`} className={l.children ? "group relative" : undefined}>
              <a
                href={l.href}
                aria-current={isCurrent(l.href) ? "page" : undefined}
                aria-haspopup={l.children ? "menu" : undefined}
                className="inline-flex items-center gap-1 py-2 text-md font-medium text-white/85 transition-colors hover:text-white focus-visible:text-white focus-visible:outline-none focus-visible:underline aria-[current=page]:text-white"
              >
                {l.label}
                {l.children && (
                  <ChevronDown size={14} strokeWidth={2} className="transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180" aria-hidden="true" />
                )}
              </a>
              {l.children && (
                // pt-3 is an invisible bridge so the menu stays open while the cursor crosses the gap
                <div className="invisible absolute left-1/2 top-full w-56 -translate-x-1/2 pt-3 opacity-0 transition-[opacity,visibility] duration-200 group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  <ul className="overflow-hidden rounded-xl border border-white/15 bg-[#0504aa] p-1.5 shadow-[0_20px_40px_-16px_rgba(2,2,60,0.55)]">
                    {l.children.map((c) => (
                      <li key={c.href}>
                        <a
                          href={c.href}
                          aria-current={pathname === c.href ? "page" : undefined}
                          className="block rounded-lg px-3.5 py-2.5 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white focus-visible:bg-white/10 focus-visible:text-white focus-visible:outline-none"
                        >
                          {c.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <a
            href={site.navCta.href}
            className={`btn !px-5 !py-2.5 hidden duration-500 sm:inline-flex ${contactCls}`}
          >
            {site.navCta.label}
          </a>
          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-white md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={22} strokeWidth={1.8} aria-hidden="true" /> : <Menu size={22} strokeWidth={1.8} aria-hidden="true" />}
          </button>
        </div>
      </nav>

      <div id="mobile-menu" hidden={!open} className="relative border-t border-white/10 px-4 pb-6 pt-2 md:hidden">
        <ul className="flex flex-col">
          {nav.map((l) => (
            <li key={`${l.label}-${l.href}`}>
              {l.children ? (
                <>
                  <button
                    type="button"
                    aria-expanded={productsOpen}
                    aria-controls="mobile-products"
                    onClick={() => setProductsOpen((o) => !o)}
                    className="flex w-full items-center justify-between py-3 text-left text-base font-medium text-white/90"
                  >
                    {l.label}
                    <ChevronDown size={16} strokeWidth={2} className={`transition-transform duration-200 ${productsOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                  </button>
                  <ul id="mobile-products" hidden={!productsOpen} className="mb-1 ml-3 border-l border-white/20 pl-4">
                    <li>
                      <a href={l.href} onClick={() => setOpen(false)} className="block py-2.5 text-sm text-white/80">
                        All products
                      </a>
                    </li>
                    {l.children.map((c) => (
                      <li key={c.href}>
                        <a href={c.href} onClick={() => setOpen(false)} className="block py-2.5 text-sm text-white/80">
                          {c.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <a href={l.href} onClick={() => setOpen(false)} className="block py-3 text-base font-medium text-white/90">
                  {l.label}
                </a>
              )}
            </li>
          ))}
        </ul>
        <a href={site.navCta.href} className="btn mt-3 w-full bg-white text-[#0504aa] hover:bg-white/90 focus-visible:ring-white focus-visible:ring-offset-[#0504aa]">
          {site.navCta.label}
        </a>
      </div>
    </header>
  );
}
