import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { execute, query, type RowDataPacket } from "../db";
import { ApiError } from "../api";
import type { MediaItem } from "./types";

/**
 * Uploads are written to UPLOAD_DIR (default ./storage/uploads, outside
 * /public because Next.js does not serve files added to /public after the
 * build) and served by app/media/[...path]/route.ts at /media/<file>.
 * On Hostinger keep this folder between deploys (it is git-ignored).
 */

export const MAX_UPLOAD_BYTES = Number(process.env.MAX_UPLOAD_MB || 8) * 1024 * 1024;

/** Allowed types → extension. SVG is excluded on purpose (it can carry scripts). */
export const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "video/mp4": "mp4",
  "video/webm": "webm",
};

export function uploadDir() {
  return path.resolve(process.env.UPLOAD_DIR || path.join(process.cwd(), "storage", "uploads"));
}

/** Checks the first bytes, so a renamed file can't pretend to be an image. */
function sniff(buf: Buffer): string | null {
  const hex = buf.subarray(0, 12).toString("hex");
  if (hex.startsWith("ffd8ff")) return "image/jpeg";
  if (hex.startsWith("89504e470d0a1a0a")) return "image/png";
  if (hex.startsWith("47494638")) return "image/gif";
  if (hex.startsWith("52494646") && buf.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  const box = buf.subarray(4, 12).toString("ascii");
  if (box === "ftypavif" || box === "ftypavis") return "image/avif";
  if (box.startsWith("ftyp")) return "video/mp4";
  if (hex.startsWith("1a45dfa3")) return "video/webm";
  return null;
}


interface Row extends RowDataPacket {
  id: number;
  filename: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  url: string;
  alt: string;
  created_at: Date;
}

const toItem = (r: Row): MediaItem => ({
  id: r.id,
  url: r.url,
  filename: r.filename,
  originalName: r.original_name,
  mimeType: r.mime_type,
  sizeBytes: r.size_bytes,
  alt: r.alt,
  createdAt: r.created_at instanceof Date ? r.created_at.toISOString() : String(r.created_at),
});

export async function listMedia(kind: "all" | "image" | "video" = "all") {
  const rows = await query<Row>(
    `SELECT * FROM media ${kind === "all" ? "" : "WHERE mime_type LIKE ?"} ORDER BY created_at DESC, id DESC LIMIT 500`,
    kind === "all" ? [] : [`${kind}/%`]
  );
  return rows.map(toItem);
}

export async function saveUpload(file: File, alt: string, opts: { imagesOnly?: boolean; maxBytes?: number } = {}): Promise<MediaItem> {
  if (file.size === 0) throw new ApiError(400, "EMPTY_FILE", "The selected file is empty.");
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError(413, "TOO_LARGE", `“${file.name}” is ${(file.size / 1048576).toFixed(1)} MB; the limit is ${MAX_UPLOAD_BYTES / 1048576} MB.`);
  }
  const buf = Buffer.from(await file.arrayBuffer());
  const type = sniff(buf);
  if (!type || !ALLOWED_TYPES[type]) {
    throw new ApiError(415, "UNSUPPORTED_TYPE", `“${file.name}” is not a supported file. Use JPG, PNG, WebP, GIF, AVIF, MP4 or WebM.`);
  }
  if (opts.imagesOnly && !type.startsWith("image/")) {
    throw new ApiError(415, "UNSUPPORTED_TYPE", `“${file.name}” is not a photo. Use JPG, PNG or WebP.`);
  }
  if (opts.maxBytes && buf.length > opts.maxBytes) {
    throw new ApiError(413, "TOO_LARGE", `The photo is ${(buf.length / 1048576).toFixed(1)} MB; the limit is ${(opts.maxBytes / 1048576).toFixed(0)} MB.`);
  }
  const base = path
    .parse(file.name)
    .name.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 50) || "file";
  const filename = `${base}-${randomBytes(4).toString("hex")}.${ALLOWED_TYPES[type]}`;
  const dir = uploadDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, filename), buf);
  const url = `/media/${filename}`;
  try {
    const res = await execute("INSERT INTO media (filename, original_name, mime_type, size_bytes, url, alt) VALUES (?, ?, ?, ?, ?, ?)", [
      filename,
      file.name.slice(0, 255),
      type,
      buf.length,
      url,
      alt.slice(0, 255),
    ]);
    return { id: res.insertId, url, filename, originalName: file.name, mimeType: type, sizeBytes: buf.length, alt, createdAt: new Date().toISOString() };
  } catch (e) {
    await unlink(path.join(dir, filename)).catch(() => {});
    throw e;
  }
}

export async function updateMediaAlt(id: number, alt: string) {
  const res = await execute("UPDATE media SET alt = ? WHERE id = ?", [alt.slice(0, 255), id]);
  if (res.affectedRows === 0) throw new ApiError(404, "NOT_FOUND", "This file no longer exists.");
}

export async function deleteMedia(id: number) {
  const rows = await query<Row>("SELECT * FROM media WHERE id = ? LIMIT 1", [id]);
  if (!rows[0]) throw new ApiError(404, "NOT_FOUND", "This file was already deleted.");
  await execute("DELETE FROM media WHERE id = ?", [id]);
  await unlink(path.join(uploadDir(), path.basename(rows[0].filename))).catch(() => {});
}
