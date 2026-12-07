"use client";

import { forwardRef, useEffect, useState } from "react";
import type { Product } from "@/content/types";
import { placeholderPackagingCanvas } from "@/lib/placeholderPackaging";
import { ZoneIcon } from "./ProductInfo";
import { ArrowRight } from "lucide-react";

export interface CardPointerState {
  x: number;
  y: number;
  active: boolean;
}

/**
 * Product card. The `stageRef` div is where the shared product canvas draws
 * the 3D bag (drei <View>). If 3D is unavailable a flat image is shown.
 * Cursor movement across the card is tracked in `pointerState` without React renders.
 */
export const ProductCard = forwardRef<
  HTMLDivElement,
  { product: Product; show3D: boolean; pointerState?: CardPointerState; index?: number }
>(function ProductCard({ product, show3D, pointerState, index }, stageRef) {
  const [img, setImg] = useState<string | null>(product.packagingImage || null);
  useEffect(() => {
    setImg(product.packagingImage || placeholderPackagingCanvas(product).toDataURL("image/png"));
  }, [product]);

  return (
    <article
      onPointerMove={(e) => {
        if (!pointerState || e.pointerType === "touch") return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
          pointerState.x = Math.max(-1, Math.min(1, nx));
          pointerState.y = Math.max(-1, Math.min(1, ny));
          pointerState.active = true;
        }
      }}
      onPointerLeave={(e) => {
        if (!pointerState || e.pointerType === "touch") return;
        pointerState.x = 0;
        pointerState.y = 0;
        pointerState.active = false;
      }}
      onPointerCancel={() => {
        if (!pointerState) return;
        pointerState.x = 0;
        pointerState.y = 0;
        pointerState.active = false;
      }}
      className="group relative flex flex-col overflow-hidden rounded-[1.75rem] bg-white shadow-[0_40px_80px_-40px_rgba(0,0,0,0.65)] ring-1 ring-white/10 transition duration-500 hover:-translate-y-1.5 hover:shadow-[0_50px_90px_-40px_rgba(0,0,0,0.75)] hover:ring-gold-300/70"
    >
      <div
        ref={stageRef}
        className="relative aspect-[4/3.3] w-full overflow-hidden"
        style={{ background: "radial-gradient(70% 60% at 50% 40%, #ffffff 0%, #eef0ff 55%, #dcdffa 100%)" }}
      >
        {/* pedestal shadow + number, drawn under the 3D bag */}
        <span aria-hidden="true" className="absolute bottom-[7%] left-1/2 h-6 w-1/2 -translate-x-1/2 rounded-[50%] bg-pond-950/15 blur-md" />
        {index !== undefined && (
          <span aria-hidden="true" className="absolute left-6 top-5 font-display text-sm font-semibold tracking-[0.2em] text-gold-600">
            {String(index).padStart(2, "0")}
          </span>
        )}
        {!show3D && img && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img} alt={`${product.name} packaging`} className="absolute left-1/2 top-1/2 h-[92%] -translate-x-1/2 -translate-y-1/2 mix-blend-multiply" />
        )}
        {show3D && <span className="sr-only">{product.name} packaging, 3D render</span>}
      </div>
      <div className="relative flex flex-1 flex-col border-t border-pond-100 p-6 sm:p-7">
        <div className="inline-flex items-center gap-2 self-start rounded-full bg-pond-100 py-1 pl-1.5 pr-3 text-pond-700">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white">
            <ZoneIcon code={product.code} className="!h-5 !w-5 text-pond-700" />
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-[0.18em]">{product.zone}</span>
        </div>
        <h3 className="mt-5 font-display text-2xl font-semibold tracking-[-0.01em] text-pond-950">{product.name}</h3>
        <p className="mt-2 flex-1 text-[15px] leading-relaxed text-ink/70">{product.homeCardText}</p>
        <a
          href={`/products/${product.slug}`}
          className="mt-7 inline-flex items-center justify-between gap-3 self-stretch rounded-full bg-pond-700 py-2 pl-6 pr-2 text-sm font-semibold text-white transition-colors duration-300 hover:bg-pond-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pond-500 focus-visible:ring-offset-2"
        >
          Explore {product.name}
          <span aria-hidden="true" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:bg-gold-400 group-hover:text-pond-950">
            <ArrowRight size={16} />
          </span>
        </a>
      </div>
    </article>
  );
});
