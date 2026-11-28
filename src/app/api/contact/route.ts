import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const data = await req.json();

    if (!data.firstName || !data.email || !data.message) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const inquiry = await prisma.contactInquiry.create({
      data: {
        firstName: String(data.firstName).trim(),
        lastName: String(data.lastName || "").trim(),
        email: String(data.email).trim().toLowerCase(),
        phone: String(data.phone || "").trim(),
        subject: String(data.subject || "Product Inquiry").trim(),
        message: String(data.message).trim(),
      },
    });

    return NextResponse.json({ success: true, inquiry });
  } catch (error) {
    console.error("Contact inquiry submission error:", error);
    return NextResponse.json({ error: "Failed to submit message" }, { status: 500 });
  }
}
