import { ok, handleError, requireAdmin, ApiError } from "@/lib/api";
import { listMedia, saveUpload } from "@/lib/admin/media";
import { isDbConfigured, DbNotConfiguredError } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    if (!isDbConfigured()) throw new DbNotConfiguredError();
    const kind = new URL(req.url).searchParams.get("kind");
    return ok(await listMedia(kind === "image" || kind === "video" ? kind : "all"));
  } catch (e) {
    return handleError(e, "media GET");
  }
}

/** multipart/form-data: file (required), alt (optional) */
export async function POST(req: Request) {
  try {
    await requireAdmin();
    if (!isDbConfigured()) throw new DbNotConfiguredError();
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      throw new ApiError(400, "BAD_FORM", "The upload could not be read. Choose the file again.");
    }
    const file = form.get("file");
    if (!(file instanceof File)) throw new ApiError(400, "NO_FILE", "Choose a file to upload.");
    const alt = typeof form.get("alt") === "string" ? String(form.get("alt")).trim() : "";
    return ok(await saveUpload(file, alt), 201);
  } catch (e) {
    return handleError(e, "media POST");
  }
}
