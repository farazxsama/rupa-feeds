import type { Metadata } from "next";
import type { Seo } from "@/content/types";

/** "a, b\nc" → ["a", "b", "c"] */
export const splitKeywords = (s: string | undefined) =>
  (s ?? "")
    .split(/[,\n]/)
    .map((k) => k.trim())
    .filter(Boolean);

/**
 * Page metadata from an admin SEO block. Empty fields fall back to `fallback`;
 * keywords left empty inherit the site-wide ones from the root layout.
 */
export function seoMetadata(seo: Partial<Seo> | undefined, fallback: Partial<Seo> = {}): Metadata {
  const title = seo?.title?.trim() || fallback.title || undefined;
  const description = seo?.description?.trim() || fallback.description || undefined;
  const keywords = splitKeywords(seo?.keywords || fallback.keywords);
  return {
    title,
    description,
    ...(keywords.length ? { keywords } : {}),
    openGraph: { title, description },
  };
}
