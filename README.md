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
| Super admin | Website dashboard + billing for every branch (view, edit, delete bills, reports, CSV export), manage users |
| Counter staff | Only `/billing` for their own branch: new bills, edit bills, record payments, customers, reports; cannot delete bills |

- **New bill**: type a phone number or name → returning customers show their totals and recent purchases with a one-click *Repeat*; add feed lines (bags × rate; the last rate for that customer is remembered), discount, payment mode (cash / UPI / card / bank / credit), amount received. Ctrl+Enter saves; the bill can be printed right away.
- Bills are numbered per branch and year: `RF{branch}-{year}-{00001}`. Customers are unique by 10-digit mobile number; each bill keeps a snapshot of the customer's details.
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
