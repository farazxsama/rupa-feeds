"use client";

import dynamic from "next/dynamic";
import { createRef, useEffect, useMemo, useRef, useState } from "react";
import type { HomeContent, Product } from "@/content/types";
import { hasWebGL } from "@/lib/quality";
import { ProductCard, type CardPointerState } from "@/components/ui/ProductCard";
import { SectionHeading } from "@/components/ui/SectionHeading";

const ProductShowcaseCanvas = dynamic(() => import("@/components/3d/ProductShowcaseCanvas"), { ssr: false });

/**
 * Normal page section after the story. The 3D bag renders are lazy: the
 * canvas mounts only while this section is near the viewport.
 */
export function ProductOverview({ overview, products }: { overview: HomeContent["overview"]; products: Product[] }) {
  const section = useRef<HTMLElement>(null);
  const slots = useMemo(() => products.map(() => createRef<HTMLDivElement>()), [products]);
  const pointerStates = useMemo<CardPointerState[]>(
    () => products.map(() => ({ x: 0, y: 0, active: false })),
    [products]
  );
  const [near, setNear] = useState(false);
  const [can3D, setCan3D] = useState(false);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setCan3D(hasWebGL() && !reduced);
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: "150px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const show3D = can3D && near && products.length > 0;

  return (
    <section
      ref={section}
      id="products"
      aria-labelledby="overview-title"
      className="relative overflow-hidden bg-pond-950 pb-20 pt-16 sm:pb-24 sm:pt-20"
    >
      {/* light falling through water + a soft brand glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 50% at 15% 0%, rgba(47,46,224,0.35) 0%, transparent 70%), radial-gradient(45% 40% at 90% 30%, rgba(216,181,101,0.12) 0%, transparent 70%), linear-gradient(180deg, #020250 0%, #030378 55%, #04048f 100%)",
          }}
        />
        <div
          className="absolute -top-20 left-1/4 h-[140%] w-[45%] -rotate-12 opacity-[0.07]"
          style={{ background: "linear-gradient(180deg, #fff 0%, transparent 70%)", filter: "blur(40px)" }}
        />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-b from-transparent to-white" />
      </div>

      <div className="relative mx-auto max-w-site px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <SectionHeading
            id="overview-title"
            kicker={overview.eyebrow}
            title={overview.title}
            align="left"
            tone="dark"
          />
          <p className="max-w-sm text-base leading-relaxed text-white/65 md:pb-2 md:text-right">{overview.body}</p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:gap-7">
          {products.map((p, i) => (
            <ProductCard
              key={p.slug}
              ref={slots[i]}
              product={p}
              index={i + 1}
              show3D={show3D}
              pointerState={pointerStates[i]}
            />
          ))}
        </div>
      </div>
      {show3D && (
        <ProductShowcaseCanvas
          products={products}
          slots={slots}
          pointerStates={pointerStates}
        />
      )}
    </section>
  );
}
