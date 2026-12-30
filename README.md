# Rupa Feeds — website + content dashboard + billing counter

Public site with a scroll-driven video → 3D pond story on the homepage, an admin dashboard (`/admin`) where every piece of text, image, product, list and per-page SEO on the site can be edited, and a branch billing counter (`/billing`) for counter staff. Content is stored in MySQL / MariaDB (Hostinger phpMyAdmin); until a database is connected the site shows its built-in content.

Stack: Next.js 15 (App Router) · React 19 · TypeScript · Tailwind 3 · three.js / React Three Fiber / drei · GSAP ScrollTrigger · mysql2 · jose (sessions) · bcryptjs.

```bash
npm install
cp .env.example .env    # fill in DB_* and JWT_SECRET (optional for local work)
npm run dev             # http://localhost:3000
npm run typecheck
npm run build && npm start
```

URL flags for QA: `?mode=fallback` (no 3D), `?mode=3d` (force 3D despite reduced motion), `?quality=low|medium|high`.

## Setting up the database (Hostinger)

1. hPanel → **Databases → MySQL Databases**: create a database and user (note name, user, password).
2. hPanel → **phpMyAdmin** → select the database → **Import** → choose `database/schema.sql` → **Go**. (Safe to run again; it never touches existing data.)
3. Set the environment variables from `.env.example` (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, optionally `UPLOAD_DIR`) and restart the app.
   If the app runs outside Hostinger, enable **Remote MySQL** for its IP and use the host shown there.
4. Open `/admin/login` — the first visit offers **Create the first admin** (a super admin). Counter staff are added under *Users & account* (role "Counter staff" + their branch) and sign in at `/billing/login`.
5. Optional: import `database/seed.sql` the same way to fill every page and list with the current built-in content in one go (safe to re-run; never overwrites edits). Without it, click **Import them to edit** in each list. Regenerate it with `npm run db:seed-sql` after changing `src/content/defaults/`.

**Upgrading a database created before the billing counter (Dec 2026):** import `database/upgrade-2026-12-billing.sql` once in phpMyAdmin. It adds user roles/branches and the billing tables (`customers`, `sales`, `sale_items`, `bill_counters`); existing admins become super admins. New installs only need `schema.sql`. If you skip it, the dashboard reports "database needs the upgrade file".

**Upgrading a database that already has the billing counter (billing v2, Dec 2026):** import `database/upgrade-2026-12b-billing-v2.sql` once. It adds feed types and stock, brands, optional phone + customer photo, custom bill numbers per brand and credit payments with interest. Existing bills keep their amounts. "Duplicate column name" means it was already imported.

**Interest methods (Dec 2026):** after the v2 file, import `database/upgrade-2026-12c-interest-method.sql` once (adds `sales.interest_method`; existing bills stay "simple"). New installs get it from `schema.sql`.

Without a database the site keeps working with built-in content; the dashboard explains what is missing. The contact form then shows a "please call or WhatsApp us" message instead of saving.

## Admin dashboard

| Section | Edits |
| --- | --- |
| Pages | Home, About, Products page (+ shared product-detail text), Branches page, Gallery page, Contact page, Shared sections (certifications / videos / testimonials headings, show/hide) |
| Lists | Products (tabs: basics, images, home page, detail page, benefits), Branches, Testimonials, Certifications, YouTube videos, Gallery photos — add, edit, duplicate, hide, reorder, delete |
| Manage | Messages (contact form inbox), Media library (uploads), Site settings (brand, logo, header tagline, menu, footer, social links, floating call/WhatsApp, home/default SEO), Users & account (password, super admins, counter staff) |

Every page document has an **SEO** group (meta title, description, keywords) and every product has an SEO tab; the home page SEO in Site settings is the site-wide default. Every page except the homepage opens with a half-screen banner (`components/ui/PageBanner.tsx`) whose image/heading are edited in that page's "Page banner" group (products: per-product banner image, falling back to the Products page default).

Every editor screen is lazy-loaded (`next/dynamic` + skeletons). Errors are shown as toasts plus inline per-field messages; saving goes live immediately (cache tag `content` is revalidated).

## Billing counter (`/billing`)

| Role | Can |
| --- | --- |
| Super admin | Website dashboard + billing for every branch (view, edit, delete bills and payments, reports, CSV export), feed types and stock, bill settings, manage users |
| Counter staff | Only `/billing` for their own branch: new bills, edit bills and bill numbers, record / edit payments, customers, reports; stock is view-only; cannot delete bills or payments |

- **New bill**: choose the brand (Rupa Feeds or RK Feeds), customer name (required), phone (optional), village and an optional photo; returning customers show their totals and recent purchases with a one-click *Repeat*. Feed lines are picked from the feed types (with the stock at that branch) or typed freely; the last rate for that customer is remembered. Payment: cash / UPI / bank / credit (card is no longer offered; old card bills still show). Ctrl+Enter saves; the bill can be printed or downloaded as a PDF.
- **Bill numbers** run per brand, branch and year: `RF{branch}-{year}-{00001}` (Rupa) and `RK{branch}-{year}-{00001}` (RK). A custom number can be typed on the bill and changed later ("Change bill no." on the bill page); numbers must be unique.
- **The printed bill** ("Bill of Supply") shows the brand's logo, name and GSTIN, the branch's full address, amount in words, the customer-signature line, the company stamp and the branch's signature. Brand names, GSTINs, logos, stamps and footer: *Admin → Manage → Bill settings*. Full bill address and signature image per branch: *Admin → Lists → Branches*. Without a stamp image a printed round seal is used.
- **Stock** (`/billing/stock`): the super admin adds feed types (Floating / Sinking / Polyculture → types such as "2 mm Starter", with bag size and usual rate) and stock per branch (bags received, or a stock count). Stock in hand = stock entries − bags sold on bills, so creating, editing or deleting a bill updates it automatically. Selling more than is in stock only shows a warning.
- **Credit**: a credit bill stores a monthly interest % (0–10). Each credit bill also stores how interest is worked out (default from Admin → Bill settings, changeable per bill): **simple** (every monthly anniversary of the bill date, on the unpaid principal), **compound** (same dates, unpaid interest also earns interest), **calendar** (on the 1st of every month; the first part month is counted by days) or **day-wise** (exact days unpaid, a month = 30 days). A month's interest is due on its date (a payment that day includes it). Payments (full or part, with date and mode) clear interest first, then principal; they can be recorded per bill or for the customer as a whole (split over open bills, oldest first), and edited later; everything is recalculated from the bill and its payments. The customer page shows the credit history (credit purchases, payments, interest, outstanding, date-wise entries). Sales lists and reports show the principal balance; bill and customer pages include interest.
- Money is stored in paise-exact decimals; "today" uses India time (`BILLING_TIMEZONE`, default `Asia/Kolkata`).
- A branch that has bills cannot be deleted (hide it instead).
- Code: `src/lib/billing/` (repo + client-safe helpers), `src/app/api/billing/*`, `src/app/billing/*`, `src/components/billing/*`. The admin and billing UIs share `src/components/dashboard/` (shell, login screen, Inter font).

## How content works

- `src/content/registry.ts` — **single source of truth**: every editable document / list, its fields (drives both the admin form and server validation), its defaults and the pages it appears on.
- `src/content/types.ts` — TypeScript shapes (keep in sync with the registry fields).
- `src/content/defaults/` — built-in content shown until the database has a saved version.
- `src/lib/content.ts` — server getters used by pages (`getDoc`, `getCollection`, `getProducts`, …). Fall back to defaults on any DB problem; never cached as fallback.
- `src/lib/admin/*` — data access for the admin API; `src/app/api/admin/*` — JSON API (`{ ok, data }` / `{ ok:false, error:{ code, message, fields? } }`).
- Tables: `site_content` (one JSON row per page document), one table per list (`products`, `branches`, `testimonials`, `certifications`, `videos`, `gallery_images`; JSON `data` + `sort_order` + `is_active`), `contact_inquiries`, `media`, `admin_users`.

To add a field: add it to the type in `types.ts`, the field list in `registry.ts`, the default in `defaults/`, then render it. No SQL change is needed.

## Uploads

Files go to `UPLOAD_DIR` (default `./storage/uploads`, git-ignored) and are served from `/media/<file>` with long-lived caching and Range support for video. Allowed: JPG, PNG, WebP, GIF, AVIF, MP4, WebM (checked by file signature; SVG is refused). Keep `UPLOAD_DIR` outside the deploy folder so uploads survive redeploys. Serverless hosts with a read-only disk (e.g. Vercel) can't store uploads — use a Node.js host such as Hostinger, or paste image URLs instead.

## Security notes

- Admin/billing pages and `/api/admin/*`, `/api/billing/*` are protected by middleware and re-checked in each route against the database (disabled or deleted users are signed out immediately; staff are limited to their branch server-side). Sessions are 8-hour HS256 JWTs in an httpOnly cookie; production refuses to sign in without a `JWT_SECRET` of ≥ 32 characters.
- Passwords: bcrypt (cost 12), min 10 chars with a letter and a number. Login and contact form are rate-limited per IP (in-memory, per process).
- Never commit `.env` or database dumps (`*.sql` other than `database/schema.sql`, `seed.sql` and `upgrade-*.sql` is git-ignored).

## Homepage story

Hero still → scroll-scrubbed video (hero → floating → dive) → dissolve into the 3D pond (sinking → polyculture → brand). Timing lives in `src/config/story.ts`; device budgets in `src/lib/quality.ts`; see `CLAUDE.md` for the scroll → 3D architecture and couplings that must be kept in sync.
