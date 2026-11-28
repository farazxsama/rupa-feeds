import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      orderBy: { order: "asc" },
    });
    return NextResponse.json({ products });
  } catch (error) {
    console.error("Products error:", error);
    return NextResponse.json({ error: "Failed to fetch products" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = await req.json();
    const product = await prisma.product.create({
      data: {
        code: data.code,
        slug: data.slug,
        name: data.name,
        zone: data.zone,
        tagline: data.tagline,
        description: data.description,
        cardDescription: data.cardDescription,
        features: data.features || [],
        indicators: data.indicators || [],
        accent: data.accent || "#C8913A",
        packagingTexture: data.packagingTexture || null,
        image: data.image || null,
        imageAlt: data.imageAlt || null,
        specs: data.specs || [],
        overviewTitle: data.overviewTitle || null,
        overviewParagraphs: data.overviewParagraphs || [],
        variantsTitle: data.variantsTitle || null,
        variants: data.variants || null,
        benefitsTitle: data.benefitsTitle || null,
        benefits: data.benefits || null,
        howTitle: data.howTitle || null,
        howIntro: data.howIntro || null,
        howSteps: data.howSteps || null,
        speciesTitle: data.speciesTitle || null,
        speciesIntro: data.speciesIntro || null,
        speciesList: data.speciesList || null,
        speciesNote: data.speciesNote || null,
        whyTitle: data.whyTitle || null,
        whyBody: data.whyBody || null,
        whyPoints: data.whyPoints || null,
        order: Number(data.order) || 0,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      },
    });

    return NextResponse.json({ success: true, product });
  } catch (error) {
    console.error("Create product error:", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
