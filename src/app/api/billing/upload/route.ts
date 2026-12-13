import { ok, handleError, requireUser, ApiError } from "@/lib/api";
import { saveUpload } from "@/lib/admin/media";
import { isDbConfigured, DbNotConfiguredError } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Counter photo upload (customer photo). multipart/form-data: file */
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (!isDbConfigured()) throw new DbNotConfiguredError();
    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      throw new ApiError(400, "BAD_FORM", "The photo could not be read. Choose it again.");
    }
    const file = form.get("file");
    if (!(file instanceof File)) throw new ApiError(400, "NO_FILE", "Choose a photo to upload.");
    const item = await saveUpload(file, `Customer photo (${user.username})`, { imagesOnly: true, maxBytes: 5 * 1024 * 1024 });
    return ok({ url: item.url }, 201);
  } catch (e) {
    return handleError(e, "billing/upload POST");
  }
}
