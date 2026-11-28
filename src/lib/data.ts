import { prisma } from "./prisma";
import { site as defaultSite } from "@/config/site";
import { products as defaultProducts, productList as defaultProductList, type Product } from "@/config/products";
import { productDetails as defaultProductDetails, type ProductDetail } from "@/config/productDetails";
import { about as defaultAbout } from "@/config/about";
import { branches as defaultBranches, type Branch } from "@/config/branches";

export async function getSiteSettings() {
  try {
    const s = await prisma.siteSetting.findUnique({
      where: { id: "default" },
    });
    if (!s) return defaultSite;

    return {
      brand: s.brandName,
      logoSrc: null,
      logoImage: s.logoImage,
      nav: defaultSite.nav,
      navCta: defaultSite.navCta,
      hero: {
        eyebrow: s.heroEyebrow,
        title: s.heroTitle,
        body: s.heroBody,
        primaryCta: { label: s.heroPrimaryCtaLabel, href: s.heroPrimaryCtaHref },
        secondaryCta: { label: s.heroSecondaryCtaLabel, href: s.heroSecondaryCtaHref },
        scrollHint: s.heroScrollHint,
      },
      dive: {
        title: s.diveTitle,
        body: s.diveBody,
      },
      brandReturn: {
        title: s.brandReturnTitle,
        body: s.brandReturnBody,
      },
      overview: {
        eyebrow: s.overviewEyebrow,
        title: s.overviewTitle,
      },
      why: {
        eyebrow: s.whyEyebrow,
        title: s.whyTitle,
        points: (s.whyPoints as { title: string; body: string }[]) || defaultSite.why.points,
      },
      finalCta: {
        title: s.finalCtaTitle,
        body: s.finalCtaBody,
        button: { label: s.finalCtaButtonLabel, href: s.finalCtaButtonHref },
        secondary: { label: s.finalCtaSecLabel, href: s.finalCtaSecHref },
      },
      footer: {
        note: s.footerNote,
        contact: [
          { label: "Email", value: s.email1 },
          { label: "Phone", value: s.phone1 },
        ],
      },
      social: {
        facebook: s.facebookUrl,
        twitter: s.twitterUrl,
        instagram: s.instagramUrl,
        youtube: s.youtubeUrl,
        whatsapp: s.whatsappUrl,
      },
    };
  } catch (err) {
    console.error("Error fetching site settings from DB, using fallback:", err);
    return defaultSite;
  }
}

export async function getProducts(): Promise<{
  map: Record<string, Product>;
  list: Product[];
}> {
  try {
    const dbProducts = await prisma.product.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
    });

    if (!dbProducts || dbProducts.length === 0) {
      return { map: defaultProducts, list: defaultProductList };
    }

    const list: Product[] = dbProducts.map((p) => ({
      id: p.code as Product["id"],
      name: p.name,
      zone: p.zone,
      tagline: p.tagline,
      description: p.description,
      cardDescription: p.cardDescription,
      features: (p.features as string[]) || [],
      indicators: (p.indicators as string[]) || undefined,
      href: `/products/${p.slug}`,
      packagingTexture: p.packagingTexture,
      accent: p.accent,
    }));

    const map: Record<string, Product> = {};
    for (const p of list) {
      map[p.id] = p;
    }

    return { map, list };
  } catch (err) {
    console.error("Error fetching products from DB, using fallback:", err);
    return { map: defaultProducts, list: defaultProductList };
  }
}

export async function getProductDetails(): Promise<ProductDetail[]> {
  try {
    const dbProducts = await prisma.product.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
    });

    if (!dbProducts || dbProducts.length === 0) {
      return defaultProductDetails;
    }

    return dbProducts.map((p) => ({
      slug: p.slug,
      name: p.name,
      image: p.image || `/img/products/${p.code}-bag.png`,
      imageAlt: p.imageAlt || `${p.name} packaging bag`,
      tagline: p.tagline,
      intro: p.description,
      cardDescription: p.cardDescription,
      specs: (p.specs as { label: string; value: string }[]) || [],
      overview: {
        title: p.overviewTitle || "",
        paragraphs: (p.overviewParagraphs as string[]) || [],
      },
      variants: p.variantsTitle
        ? {
            title: p.variantsTitle,
            items: (p.variants as { name: string; summary: string; points: string[] }[]) || [],
          }
        : undefined,
      benefits: {
        title: p.benefitsTitle || "Key Benefits",
        items: (p.benefits as { title: string; body?: string }[]) || [],
      },
      how: {
        title: p.howTitle || "How to Feed",
        intro: p.howIntro || "",
        steps: (p.howSteps as { title: string; body: string }[]) || [],
      },
      species: {
        title: p.speciesTitle || "Suitable Species",
        intro: p.speciesIntro || "",
        list: (p.speciesList as string[]) || [],
        note: p.speciesNote || "",
      },
      why: {
        title: p.whyTitle || "Why Choose",
        body: p.whyBody || "",
        points: (p.whyPoints as string[]) || [],
      },
    }));
  } catch (err) {
    console.error("Error fetching product details from DB, using fallback:", err);
    return defaultProductDetails;
  }
}

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  const all = await getProductDetails();
  return all.find((p) => p.slug === slug) || null;
}

export async function getBranches(): Promise<Branch[]> {
  try {
    const dbBranches = await prisma.branch.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
    });

    if (!dbBranches || dbBranches.length === 0) {
      return defaultBranches;
    }

    return dbBranches.map((b) => ({
      name: b.name,
      address: b.address,
      phone: { label: b.phone, tel: b.phone.replace(/\s+/g, "") },
      email: b.email,
      mapSrc: b.mapSrc,
    }));
  } catch (err) {
    console.error("Error fetching branches from DB, using fallback:", err);
    return defaultBranches;
  }
}

export async function getAboutContent() {
  try {
    const a = await prisma.aboutPage.findUnique({
      where: { id: "default" },
    });

    const dbTestimonials = await prisma.testimonial.findMany({
      where: { isActive: true },
      orderBy: { order: "asc" },
    });

    if (!a) return defaultAbout;

    return {
      hero: {
        eyebrow: a.heroEyebrow,
        title: a.heroTitle,
        body: a.heroBody,
        image: a.heroImage,
        imageLabel: "Hero image",
      },
      intro: {
        eyebrow: a.introEyebrow,
        title: a.introTitle,
        paragraphs: (a.introParagraphs as string[]) || defaultAbout.intro.paragraphs,
        image: a.introImage,
        imageLabel: "Farm / harvest photo",
      },
      why: {
        title: a.whyTitle,
        points: (a.whyPoints as string[]) || defaultAbout.why.points,
        closing: a.whyClosing,
        motto: a.whyMotto,
      },
      purpose: {
        image: null,
        mission: {
          title: a.missionTitle,
          body: a.missionBody,
        },
        vision: {
          title: a.visionTitle,
          body: a.visionBody,
        },
      },
      journey: {
        title: a.journeyTitle,
        milestones: (a.milestones as { year: string; title: string; body: string }[]) || [],
        emptyNote: defaultAbout.journey.emptyNote,
      },
      values: {
        title: a.valuesTitle,
        items: (a.values as { icon: "trophy" | "handshake" | "bulb"; title: string; body: string }[]) || defaultAbout.values.items,
      },
      csr: {
        title: a.csrTitle,
        body: a.csrBody,
        links: defaultAbout.csr.links,
      },
      testimonials: {
        title: defaultAbout.testimonials.title,
        body: defaultAbout.testimonials.body,
        items:
          dbTestimonials.length > 0
            ? dbTestimonials.map((t) => ({
                name: t.name,
                role: t.role || "",
                quote: t.quote,
              }))
            : defaultAbout.testimonials.items,
      },
    };
  } catch (err) {
    console.error("Error fetching about content from DB, using fallback:", err);
    return defaultAbout;
  }
}
