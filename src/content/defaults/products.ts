import type { Product, ProductCode } from "../types";
import { productDetails } from "./productDetails";

/**
 * Built-in products: the detail copy plus the homepage story / card copy.
 * Feature bullets are deliberately behavioural (where the feed sits in the
 * water) — no invented nutritional claims.
 */
const story: Record<string, Pick<Product, "code" | "zone" | "homeCardText" | "storyText" | "features" | "indicators" | "packagingImage" | "accent">> = {
  "floating-feeds": {
    code: "floating",
    zone: "Water surface",
    storyText: "Designed to remain on the water surface for easy feeding observation.",
    homeCardText: "Pellets stay on the surface so you can watch your fish feed.",
    features: ["High visibility feeding", "Easy feeding observation", "Designed for surface-feeding fish", "Consistent pellet performance"],
    indicators: [],
    packagingImage: "/img/products/floating-bag.png",
    accent: "#C8913A",
  },
  "sinking-feeds": {
    code: "sinking",
    zone: "Water column to bottom",
    storyText: "Designed to descend through the water column for deeper feeding zones.",
    homeCardText: "Pellets travel down through the water to reach deeper feeders.",
    features: ["Designed for deeper feeding", "Controlled sinking behaviour", "Suitable for bottom / deeper feeding fish"],
    indicators: [],
    packagingImage: "/img/products/sinking-bag.jpeg",
    accent: "#3E7F6E",
  },
  "poly-culture-feeds": {
    code: "polyculture",
    zone: "Shared feeding zone",
    storyText: "Designed for aquaculture environments where fish and shrimp are raised together.",
    homeCardText: "Made for ponds where fish and shrimp are raised together.",
    features: ["Made for mixed fish + shrimp ponds", "Works with dedicated feeding areas", "Reaches the bottom where shrimp feed"],
    indicators: ["Fish", "Shrimp"],
    packagingImage: "/img/products/polyculture-bag.png",
    accent: "#8E6220",
  },
};

const blank = { code: "other" as ProductCode, zone: "", storyText: "", homeCardText: "", features: [], indicators: [], packagingImage: "", accent: "#0504AA" };

export const defaultProducts: Product[] = productDetails.map((d) => {
  const s = story[d.slug] ?? blank;
  return {
    slug: d.slug,
    name: d.name,
    code: s.code,
    zone: s.zone,
    tagline: d.tagline,
    homeCardText: s.homeCardText,
    storyText: s.storyText,
    summary: d.cardDescription,
    intro: d.intro,
    features: s.features,
    indicators: s.indicators,
    packagingImage: s.packagingImage,
    accent: s.accent,
    image: d.image,
    imageAlt: d.imageAlt,
    specs: d.specs,
    overview: d.overview,
    variants: d.variants ?? { title: "Available formulations", items: [] },
    benefits: { title: d.benefits.title, items: d.benefits.items.map((b) => ({ title: b.title, body: b.body ?? "" })) },
    how: d.how,
    species: d.species,
    why: d.why,
    bannerImage: "",
    seo: { title: "", description: "", keywords: "" },
  };
});
