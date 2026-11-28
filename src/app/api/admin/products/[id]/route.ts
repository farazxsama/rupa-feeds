import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const product = await prisma.product.findUnique({
      where: { id },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    return NextResponse.json({ product });
  } catch (error) {
    console.error("Fetch product error:", error);
    return NextResponse.json({ error: "Failed to fetch product" }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const data = await req.json();

    const product = await prisma.product.update({
      where: { id },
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
        packagingTexture: data.packagingTexture,
        image: data.image,
        imageAlt: data.imageAlt,
        specs: data.specs || [],
        overviewTitle: data.overviewTitle,
        overviewParagraphs: data.overviewParagraphs || [],
        variantsTitle: data.variantsTitle,
        variants: data.variants,
        benefitsTitle: data.benefitsTitle,
        benefits: data.benefits,
        howTitle: data.howTitle,
        howIntro: data.howIntro,
        howSteps: data.howSteps,
        speciesTitle: data.speciesTitle,
        speciesIntro: data.speciesIntro,
        speciesList: data.speciesList,
        speciesNote: data.speciesNote,
        whyTitle: data.whyTitle,
        whyBody: data.whyBody,
        whyPoints: data.whyPoints,
        order: Number(data.order) || 0,
        isActive: data.isActive !== undefined ? Boolean(data.isActive) : true,
      },
    });

    return NextResponse.json({ success: true, product });
  } catch (error) {
    console.error("Update product error:", error);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    await prisma.product.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete product error:", error);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
