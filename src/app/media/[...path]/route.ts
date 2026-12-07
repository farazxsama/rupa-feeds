import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { ALLOWED_TYPES, uploadDir } from "@/lib/admin/media";

const TYPE_BY_EXT = Object.fromEntries(Object.entries(ALLOWED_TYPES).map(([mime, ext]) => [ext, mime]));
const SAFE_NAME = /^[a-z0-9-]+\.[a-z0-9]+$/;

const stream = (file: string, opts?: { start: number; end: number }) =>
  Readable.toWeb(createReadStream(file, opts)) as unknown as ReadableStream<Uint8Array>;

/**
 * Serves files uploaded from the admin (see lib/admin/media.ts): flat folder,
 * strict file names (no path traversal), Range requests for video seeking.
 */
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const parts = (await params).path;
  const name = parts.length === 1 ? parts[0] : "";
  const type = TYPE_BY_EXT[name.split(".").pop() ?? ""];
  if (!SAFE_NAME.test(name) || !type) return new Response("Not found", { status: 404 });

  const file = path.join(uploadDir(), name);
  let size: number;
  let etag: string;
  try {
    const info = await stat(file);
    size = info.size;
    etag = `"${info.size.toString(16)}-${Math.floor(info.mtimeMs).toString(16)}"`;
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const headers: Record<string, string> = {
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    // File names are unique per upload, so they can be cached for a long time.
    "Cache-Control": "public, max-age=31536000, immutable",
    ETag: etag,
    "X-Content-Type-Options": "nosniff",
  };
  if (req.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers });

  const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  if (range && (range[1] || range[2])) {
    let start = range[1] ? Number(range[1]) : size - Number(range[2]);
    let end = range[1] && range[2] ? Number(range[2]) : size - 1;
    start = Math.max(0, start);
    end = Math.min(size - 1, end);
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { ...headers, "Content-Range": `bytes */${size}` } });
    }
    return new Response(stream(file, { start, end }), {
      status: 206,
      headers: { ...headers, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }
  return new Response(stream(file), { headers: { ...headers, "Content-Length": String(size) } });
}
