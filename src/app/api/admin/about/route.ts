import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const about = await prisma.aboutPage.findUnique({
      where: { id: "default" },
    });
    return NextResponse.json({ about });
  } catch (error) {
    console.error("About error:", error);
    return NextResponse.json({ error: "Failed to fetch about content" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const data = await req.json();

    const about = await prisma.aboutPage.upsert({
      where: { id: "default" },
      update: {
        heroEyebrow: data.heroEyebrow,
        heroTitle: data.heroTitle,
        heroBody: data.heroBody,
        heroImage: data.heroImage,
        introEyebrow: data.introEyebrow,
        introTitle: data.introTitle,
        introParagraphs: data.introParagraphs || [],
        introImage: data.introImage,
        whyTitle: data.whyTitle,
        whyPoints: data.whyPoints || [],
        whyClosing: data.whyClosing,
        whyMotto: data.whyMotto,
        missionTitle: data.missionTitle,
        missionBody: data.missionBody,
        visionTitle: data.visionTitle,
        visionBody: data.visionBody,
        journeyTitle: data.journeyTitle,
        milestones: data.milestones || [],
        valuesTitle: data.valuesTitle,
        values: data.values || [],
        csrTitle: data.csrTitle,
        csrBody: data.csrBody,
      },
      create: {
        id: "default",
        heroEyebrow: data.heroEyebrow,
        heroTitle: data.heroTitle,
        heroBody: data.heroBody,
        heroImage: data.heroImage,
        introEyebrow: data.introEyebrow,
        introTitle: data.introTitle,
        introParagraphs: data.introParagraphs || [],
        introImage: data.introImage,
        whyTitle: data.whyTitle,
        whyPoints: data.whyPoints || [],
        whyClosing: data.whyClosing,
        whyMotto: data.whyMotto,
        missionTitle: data.missionTitle,
        missionBody: data.missionBody,
        visionTitle: data.visionTitle,
        visionBody: data.visionBody,
        journeyTitle: data.journeyTitle,
        milestones: data.milestones || [],
        valuesTitle: data.valuesTitle,
        values: data.values || [],
        csrTitle: data.csrTitle,
        csrBody: data.csrBody,
      },
    });

    return NextResponse.json({ success: true, about });
  } catch (error) {
    console.error("Update about error:", error);
    return NextResponse.json({ error: "Failed to update about content" }, { status: 500 });
  }
}
