import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { site } from "../src/config/site";
import { products } from "../src/config/products";
import { productDetails } from "../src/config/productDetails";
import { about } from "../src/config/about";
import { branches } from "../src/config/branches";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting seed...");

  // 1. Admin User
  const adminPasswordHash = await bcrypt.hash("admin", 10);
  const admin = await prisma.adminUser.upsert({
    where: { email: "admin@rupafeeds.com" },
    update: {},
    create: {
      email: "admin@rupafeeds.com",
      password: adminPasswordHash,
      name: "Rupa Admin",
      role: "superadmin",
    },
  });
  console.log("✅ Admin user ready:", admin.email);

  // 2. Site Settings
  await prisma.siteSetting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      brandName: site.brand,
      logoImage: site.logoImage,
      email1: site.footer.contact[0]?.value || "hello@rupafeeds.example",
      email2: "support@rupafeeds.com",
      phone1: site.footer.contact[1]?.value || "+91 00000 00000",
      phone2: "+91 93948 90946",
      whatsapp: "+919398490946",
      address: "Madepalle, Eluru, Andhra Pradesh 534004",
      heroEyebrow: site.hero.eyebrow,
      heroTitle: site.hero.title,
      heroBody: site.hero.body,
      heroPrimaryCtaLabel: site.hero.primaryCta.label,
      heroPrimaryCtaHref: site.hero.primaryCta.href,
      heroSecondaryCtaLabel: site.hero.secondaryCta.label,
      heroSecondaryCtaHref: site.hero.secondaryCta.href,
      heroScrollHint: site.hero.scrollHint,
      diveTitle: site.dive.title,
      diveBody: site.dive.body,
      brandReturnTitle: site.brandReturn.title,
      brandReturnBody: site.brandReturn.body,
      overviewEyebrow: site.overview.eyebrow,
      overviewTitle: site.overview.title,
      whyEyebrow: site.why.eyebrow,
      whyTitle: site.why.title,
      whyPoints: site.why.points,
      finalCtaTitle: site.finalCta.title,
      finalCtaBody: site.finalCta.body,
      finalCtaButtonLabel: site.finalCta.button.label,
      finalCtaButtonHref: site.finalCta.button.href,
      finalCtaSecLabel: site.finalCta.secondary.label,
      finalCtaSecHref: site.finalCta.secondary.href,
      footerNote: site.footer.note,
      facebookUrl: "https://www.facebook.com/Rupafeeds/",
      twitterUrl: "https://x.com/RUPA_PELLETS",
      instagramUrl: "https://www.instagram.com/rupa_feeds/?hl=en",
      youtubeUrl: "https://www.youtube.com/@RUPAFEEDS",
      whatsappUrl: "https://wa.me/919440431234",
    },
  });
  console.log("✅ Site settings seeded");

  // 3. Products
  const productKeys = Object.keys(products) as (keyof typeof products)[];
  let order = 0;
  for (const key of productKeys) {
    const p = products[key];
    const detail = productDetails.find((d) => d.slug.includes(key)) || productDetails[order];

    await prisma.product.upsert({
      where: { code: p.id },
      update: {},
      create: {
        code: p.id,
        slug: p.href.replace("/products/", "") || `${p.id}-feeds`,
        name: p.name,
        zone: p.zone,
        tagline: p.tagline,
        description: p.description,
        cardDescription: p.cardDescription,
        features: p.features,
        indicators: p.indicators || [],
        accent: p.accent,
        packagingTexture: p.packagingTexture,
        image: detail?.image || `/img/products/${p.id}-bag.png`,
        imageAlt: detail?.imageAlt || `${p.name} packaging bag`,
        specs: detail?.specs || [],
        overviewTitle: detail?.overview?.title || "",
        overviewParagraphs: detail?.overview?.paragraphs || [],
        variantsTitle: detail?.variants?.title || null,
        variants: (detail?.variants?.items as any) || undefined,
        benefitsTitle: detail?.benefits?.title || null,
        benefits: (detail?.benefits?.items as any) || undefined,
        howTitle: detail?.how?.title || null,
        howIntro: detail?.how?.intro || null,
        howSteps: (detail?.how?.steps as any) || undefined,
        speciesTitle: detail?.species?.title || null,
        speciesIntro: detail?.species?.intro || null,
        speciesList: (detail?.species?.list as any) || undefined,
        speciesNote: detail?.species?.note || null,
        whyTitle: detail?.why?.title || null,
        whyBody: detail?.why?.body || null,
        whyPoints: (detail?.why?.points as any) || undefined,
        order: order++,
        isActive: true,
      },
    });
  }
  console.log("✅ Products seeded");

  // 4. Branches
  let branchOrder = 0;
  for (const b of branches) {
    await prisma.branch.create({
      data: {
        name: b.name,
        address: b.address,
        phone: b.phone.label,
        email: b.email,
        mapSrc: b.mapSrc,
        order: branchOrder++,
        isActive: true,
      },
    });
  }
  console.log("✅ Branches seeded");

  // 5. Testimonials
  let testOrder = 0;
  for (const t of about.testimonials.items) {
    await prisma.testimonial.create({
      data: {
        name: t.name,
        role: t.place || "",
        quote: t.quote,
        stars: 5,
        order: testOrder++,
        isActive: true,
      },
    });
  }

  console.log("✅ Testimonials seeded");

  // 6. About Page Content
  await prisma.aboutPage.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      heroEyebrow: about.hero.eyebrow,
      heroTitle: about.hero.title,
      heroBody: about.hero.body,
      heroImage: about.hero.image,
      introEyebrow: about.intro.eyebrow,
      introTitle: about.intro.title,
      introParagraphs: about.intro.paragraphs,
      introImage: about.intro.image,
      whyTitle: about.why.title,
      whyPoints: about.why.points,
      whyClosing: about.why.closing,
      whyMotto: about.why.motto,
      missionTitle: about.purpose.mission.title,
      missionBody: about.purpose.mission.body,
      visionTitle: about.purpose.vision.title,
      visionBody: about.purpose.vision.body,
      journeyTitle: about.journey.title,
      milestones: about.journey.milestones,
      valuesTitle: about.values.title,
      values: about.values.items,
      csrTitle: about.csr.title,
      csrBody: about.csr.body,
    },
  });
  console.log("✅ About page seeded");

  console.log("🎉 All data seeded successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
