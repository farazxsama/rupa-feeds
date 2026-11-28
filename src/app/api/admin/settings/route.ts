import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const settings = await prisma.siteSetting.findUnique({
      where: { id: "default" },
    });
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("Settings error:", error);
    return NextResponse.json({ error: "Failed to fetch settings" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = await req.json();

    const settings = await prisma.siteSetting.upsert({
      where: { id: "default" },
      update: {
        brandName: data.brandName,
        logoImage: data.logoImage,
        email1: data.email1,
        email2: data.email2,
        phone1: data.phone1,
        phone2: data.phone2,
        whatsapp: data.whatsapp,
        address: data.address,
        heroEyebrow: data.heroEyebrow,
        heroTitle: data.heroTitle,
        heroBody: data.heroBody,
        heroPrimaryCtaLabel: data.heroPrimaryCtaLabel,
        heroPrimaryCtaHref: data.heroPrimaryCtaHref,
        heroSecondaryCtaLabel: data.heroSecondaryCtaLabel,
        heroSecondaryCtaHref: data.heroSecondaryCtaHref,
        heroScrollHint: data.heroScrollHint,
        diveTitle: data.diveTitle,
        diveBody: data.diveBody,
        brandReturnTitle: data.brandReturnTitle,
        brandReturnBody: data.brandReturnBody,
        overviewEyebrow: data.overviewEyebrow,
        overviewTitle: data.overviewTitle,
        whyEyebrow: data.whyEyebrow,
        whyTitle: data.whyTitle,
        whyPoints: data.whyPoints,
        finalCtaTitle: data.finalCtaTitle,
        finalCtaBody: data.finalCtaBody,
        finalCtaButtonLabel: data.finalCtaButtonLabel,
        finalCtaButtonHref: data.finalCtaButtonHref,
        finalCtaSecLabel: data.finalCtaSecLabel,
        finalCtaSecHref: data.finalCtaSecHref,
        footerNote: data.footerNote,
        facebookUrl: data.facebookUrl,
        twitterUrl: data.twitterUrl,
        instagramUrl: data.instagramUrl,
        youtubeUrl: data.youtubeUrl,
        whatsappUrl: data.whatsappUrl,
      },
      create: {
        id: "default",
        brandName: data.brandName || "Rupa Feeds",
        logoImage: data.logoImage || "/img/rupa-logo.png",
        email1: data.email1 || "Rupafeed@gmail.com",
        email2: data.email2,
        phone1: data.phone1 || "94404 31234",
        phone2: data.phone2,
        whatsapp: data.whatsapp,
        address: data.address,
        heroEyebrow: data.heroEyebrow,
        heroTitle: data.heroTitle,
        heroBody: data.heroBody,
        heroPrimaryCtaLabel: data.heroPrimaryCtaLabel,
        heroPrimaryCtaHref: data.heroPrimaryCtaHref,
        heroSecondaryCtaLabel: data.heroSecondaryCtaLabel,
        heroSecondaryCtaHref: data.heroSecondaryCtaHref,
        heroScrollHint: data.heroScrollHint,
        diveTitle: data.diveTitle,
        diveBody: data.diveBody,
        brandReturnTitle: data.brandReturnTitle,
        brandReturnBody: data.brandReturnBody,
        overviewEyebrow: data.overviewEyebrow,
        overviewTitle: data.overviewTitle,
        whyEyebrow: data.whyEyebrow,
        whyTitle: data.whyTitle,
        whyPoints: data.whyPoints || [],
        finalCtaTitle: data.finalCtaTitle,
        finalCtaBody: data.finalCtaBody,
        finalCtaButtonLabel: data.finalCtaButtonLabel,
        finalCtaButtonHref: data.finalCtaButtonHref,
        finalCtaSecLabel: data.finalCtaSecLabel,
        finalCtaSecHref: data.finalCtaSecHref,
        footerNote: data.footerNote,
        facebookUrl: data.facebookUrl,
        twitterUrl: data.twitterUrl,
        instagramUrl: data.instagramUrl,
        youtubeUrl: data.youtubeUrl,
        whatsappUrl: data.whatsappUrl,
      },
    });

    return NextResponse.json({ success: true, settings });
  } catch (error) {
    console.error("Update settings error:", error);
    return NextResponse.json({ error: "Failed to update settings" }, { status: 500 });
  }
}
