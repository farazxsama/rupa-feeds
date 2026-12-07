"use client";

import { api } from "./api";
import type { MediaItem } from "@/lib/admin/types";

/** File types the server accepts (see lib/admin/media.ts). */
export const ACCEPT = {
  image: "image/jpeg,image/png,image/webp,image/gif,image/avif",
  video: "video/mp4,video/webm",
  all: "image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm",
};

/** Uploads one file to the media library; resolves with the stored item. */
export async function uploadFile(file: File, alt = ""): Promise<MediaItem> {
  const form = new FormData();
  form.append("file", file);
  form.append("alt", alt);
  return api<MediaItem>("/api/admin/media", { method: "POST", form });
}
