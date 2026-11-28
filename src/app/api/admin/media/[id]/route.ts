import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import fs from "fs/promises";
import path from "path";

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
    const item = await prisma.mediaItem.findUnique({ where: { id } });

    if (!item) {
      return NextResponse.json({ error: "Media not found" }, { status: 404 });
    }

    // Attempt to delete file from disk
    const filePath = path.join(process.cwd(), "public", "uploads", item.filename);
    try {
      await fs.unlink(filePath);
    } catch {
      // file may already have been removed
    }

    await prisma.mediaItem.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete media error:", error);
    return NextResponse.json({ error: "Failed to delete media" }, { status: 500 });
  }
}
