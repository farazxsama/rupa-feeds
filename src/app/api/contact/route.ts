import { ok, fail, handleError, readJson, clientIp } from "@/lib/api";
import { createInquiry } from "@/lib/admin/inquiries";
import { isDbConfigured } from "@/lib/db";
import { rateLimit } from "@/lib/rateLimit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Public contact form endpoint. Mirrors the client-side checks in ContactForm.tsx. */
export async function POST(req: Request) {
  try {
    const limit = rateLimit(`contact:${clientIp(req)}`, 5, 10 * 60_000);
    if (!limit.ok) return fail(429, "RATE_LIMITED", "You have sent several messages in a short time. Please wait a few minutes and try again.");

    const body = await readJson(req);
    // Honeypot: real visitors never fill the hidden "website" field.
    if (str(body.website, 200)) return ok({ received: true });

    const v = {
      firstName: str(body.firstName, 80),
      lastName: str(body.lastName, 80),
      email: str(body.email, 254).toLowerCase(),
      phone: str(body.phone, 30),
      subject: str(body.subject, 120),
      message: str(body.message, 5000),
    };
    const fields: Record<string, string> = {};
    if (!v.firstName) fields.firstName = "Please enter your first name.";
    if (!v.lastName) fields.lastName = "Please enter your last name.";
    if (!EMAIL_RE.test(v.email)) fields.email = "Please enter a valid email address.";
    const digits = v.phone.replace(/\D/g, "");
    if (/[^\d\s+()-]/.test(v.phone) || digits.length < 10 || digits.length > 13) fields.phone = "Please enter a valid phone number (10 digits).";
    if (!v.subject) fields.subject = "Please choose a subject.";
    if (v.message.length < 10) fields.message = "Please add a little more detail (at least 10 characters).";
    if (Object.keys(fields).length) return fail(422, "VALIDATION", "Please correct the highlighted fields and try again.", fields);

    if (!isDbConfigured()) {
      console.error("[contact] Inquiry not stored: database not configured.");
      return fail(503, "UNAVAILABLE", "Our message service is temporarily unavailable. Please call or WhatsApp us instead.");
    }
    await createInquiry(v);
    return ok({ received: true }, 201);
  } catch (e) {
    return handleError(e, "contact POST");
  }
}
