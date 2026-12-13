import type { BillSettings } from "@/lib/billing/shared";
/**
 * Shapes of every piece of editable content. Each type mirrors the field
 * list of the same name in ./registry.ts — change both together.
 */

export type Link = { label: string; href: string };
export type Seo = { title: string; description: string; keywords: string };
export type Hero = { eyebrow: string; title: string; body: string; /** Banner background photo. */ image: string };

export const SOCIAL_PLATFORMS = ["Facebook", "Instagram", "X", "YouTube", "WhatsApp", "LinkedIn"] as const;
export type SocialPlatform = (typeof SOCIAL_PLATFORMS)[number];

/* ------------------------------ documents ------------------------------ */

export type Settings = {
  brand: string;
  wordmark: string;
  /** Short line beside the logo in the header, e.g. "Best Feed, Best Growth". */
  headerTagline: string;
  logoImage: string;
  nav: Link[];
  navCta: Link;
  footer: { tagline: string; note: string; contacts: { label: string; value: string }[] };
  socials: { platform: SocialPlatform; url: string }[];
  floating: { showCall: boolean; tel: string; showWhatsapp: boolean; whatsapp: string };
  seo: Seo;
};

export type HomeContent = {
  hero: Hero & { primaryCta: Link; secondaryCta: Link; scrollHint: string; image: string; imageMobile: string };
  dive: { eyebrow: string; body: string };
  brandReturn: { kicker: string; title: string; body: string };
  overview: { eyebrow: string; title: string; body: string };
  finalCta: { kicker: string; title: string; body: string; primary: Link; secondary: Link; image: string };
};

export type AboutContent = {
  seo: Seo;
  hero: Hero;
  heroVideo: string;
  heroPoster: string;
  intro: { eyebrow: string; title: string; paragraphs: string[]; image: string; imageLabel: string };
  why: { kicker: string; title: string; points: string[]; closing: string; motto: string };
  quickLinks: { title: string; body: string; cta: string; href: string }[];
  values: { title: string; items: { icon: "trophy" | "handshake" | "bulb" | "leaf" | "shield" | "users"; title: string; body: string }[] };
  social: { title: string; body: string };
};

export type ContactContent = {
  seo: Seo;
  hero: Hero;
  address: { title: string; lines: string[] };
  emails: string[];
  phones: { label: string; tel: string }[];
  form: { kicker: string; title: string; body: string; success: string; failure: string };
  dealers: { title: string; body: string };
  hours: { title: string; rows: { days: string; time: string }[] };
  map: { kicker: string; title: string; embedSrc: string };
};

export type BranchesPageContent = {
  seo: Seo;
  hero: Hero;
  list: { kicker: string; title: string };
  cta: { title: string; body: string; button: Link };
};

export type GalleryPageContent = { seo: Seo; hero: Hero };

export type ProductsPageContent = {
  seo: Seo;
  hero: Hero & { primaryLabel: string; secondary: Link };
  range: { kicker: string; title: string };
  about: { kicker: string; title: string; paragraphs: string[]; motto: string; points: string[] };
  cta: { title: string; body: string; button: Link };
  detail: { banner: string; relatedKicker: string; relatedTitle: string; ctaTitle: string; ctaBody: string };
};

export type SectionsContent = {
  certifications: { show: boolean; kicker: string; title: string; body: string };
  videos: { show: boolean; kicker: string; title: string };
  testimonials: { show: boolean; kicker: string; title: string };
};

/* ----------------------------- collections ----------------------------- */

export type ProductCode = "floating" | "sinking" | "polyculture" | "other";

export type Product = {
  slug: string;
  name: string;
  code: ProductCode;
  zone: string;
  tagline: string;
  /** Home page product card text. */
  homeCardText: string;
  /** Glass panel in the homepage story (floating feed). */
  storyText: string;
  /** Short summary for related-product cards. */
  summary: string;
  intro: string;
  features: string[];
  indicators: string[];
  /** Front-on bag photo used for the 3D bag and listing images. Empty = generated placeholder. */
  packagingImage: string;
  accent: string;
  image: string;
  imageAlt: string;
  specs: { label: string; value: string }[];
  overview: { title: string; paragraphs: string[] };
  variants: { title: string; items: { name: string; summary: string; points: string[] }[] };
  benefits: { title: string; items: { title: string; body: string }[] };
  how: { title: string; intro: string; steps: { title: string; body: string }[] };
  species: { title: string; intro: string; list: string[]; note: string };
  why: { title: string; body: string; points: string[] };
  /** Banner photo for this product's page ("" = the shared default). */
  bannerImage: string;
  /** Product page SEO; empty values fall back to the product name / intro. */
  seo: Seo;
};

export type Branch = { name: string; address: string; phoneLabel: string; phoneTel: string; email: string; mapSrc: string; billAddress?: string; signature?: string };
export type Testimonial = { name: string; place: string; quote: string; stars: number };
export type Certification = { name: string; detail: string; image: string };
export type Video = { title: string; url: string };
export type GalleryItem = { title: string; category: string; src: string; alt: string; width: "standard" | "wide"; height: "tall" | "compact" };

/** A collection entry as the public site sees it. */
export type Item<T> = T & { id: string };

/** A collection entry as the admin sees it. */
export type AdminItem<T> = { id: number; data: T; isActive: boolean; sortOrder: number; updatedAt: string | null };

export type DocMap = {
  settings: Settings;
  home: HomeContent;
  about: AboutContent;
  contact: ContactContent;
  branchesPage: BranchesPageContent;
  galleryPage: GalleryPageContent;
  productsPage: ProductsPageContent;
  sections: SectionsContent;
  billing: BillSettings;
};
export type DocKey = keyof DocMap;

export type CollectionMap = {
  products: Product;
  branches: Branch;
  testimonials: Testimonial;
  certifications: Certification;
  videos: Video;
  gallery: GalleryItem;
};
export type CollectionName = keyof CollectionMap;
