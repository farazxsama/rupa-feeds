# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Website for Rupa Feeds (aquaculture feed) with a MySQL-backed admin dashboard (`/admin`). The homepage is a scroll-driven 3D story in one continuous pond scene — surface → floating feed → dive → sinking feed → pond bottom → polyculture (fish + shrimp) → brand/CTA. Next.js 15 App Router, React 19, TypeScript (strict), Tailwind 3, three.js via React Three Fiber + drei, GSAP ScrollTrigger.

Public pages live in `src/app/(site)/` (home, about, products, products/[slug], branches, gallery, contact); the admin lives in `src/app/admin/` (`login` + the signed-in `(panel)` group). The branch billing counter lives in `src/app/billing/` (`login` + the signed-in `(app)` group). See "Content & admin" and "Billing" below.

> **Update (2026-11-29):** the top of the story (hero → floating → dive) is a scroll-scrubbed video (`components/ui/StoryVideo.tsx`) pinned over the 3D canvas; each beat plays its own slice (`STORY_VIDEO.segments` in `config/story.ts`, retimed together with `BEATS` vh). Over `STORY_VIDEO.handoff` (dive-local) the video dissolves into the 3D pond, whose camera is already underwater, and the 3D carries sinking → polyculture → brand as described below. The 3D loop pauses while the video fully covers it (once the scene is ready). Without WebGL / with reduced motion there is no 3D: the video carries the whole story and fades to `pond-950` at the end. Before the video, `components/ui/HeroIntro.tsx` shows a still + the hero headline/CTAs (text/images come from the `home` CMS document; only `HERO_INTRO.fade` timing stays in `config/story.ts`) that zooms, blurs and fades away over the first half of the hero beat. Lower sections share `components/ui/SectionHeading.tsx`; the brand accent is the `gold` palette (from the logo crown) in `tailwind.config.ts`, used sparingly (kickers, stars, hairlines, `btn-gold`). UI conventions: icons come from `lucide-react` (inline SVG only for brand logos in `SocialLinks`/`FloatingContact`/about socials and for illustrations such as `ZoneIcon`, the CTA ripples); every section container uses `max-w-site` (1440px, defined in `tailwind.config.ts`) instead of `max-w-7xl`. Video files must be re-encoded with short GOPs and no audio (`-an -g 6 -keyint_min 6 -sc_threshold 0 -movflags +faststart`) or scrubbing stutters.

## Commands

```bash
npm run dev            # http://localhost:3000
npm run build          # production build (SSR-capable)
npm run start
npm run typecheck      # tsc --noEmit — the only automated check
```

There is no test runner and no lint script; verify changes with `npm run typecheck` and by looking at the page. No static export: the site needs a Node server (API routes, DB, uploads). Env vars are documented in `.env.example`; everything works without a DB (built-in defaults).

URL flags for QA: `?mode=fallback` (no 3D; the video carries the story), `?mode=3d` (force 3D despite reduced motion), `?quality=low|medium|high`.

## Architecture

### Content & admin (no Prisma — plain mysql2)

- `src/content/registry.ts` is the single source of truth: `DOCS` (page documents: settings, home, about, contact, branchesPage, galleryPage, productsPage, sections, billing) and `COLLECTIONS` (products, branches, testimonials, certifications, videos, gallery). Each entry's field list (`src/content/fields.ts` builders) drives the admin form, server validation (`coerce`) and safe reads (`fill`). Shapes in `src/content/types.ts`, built-in content in `src/content/defaults/`. Adding a field = type + registry field + default + render; no SQL change.
- Storage (`database/schema.sql`, imported via phpMyAdmin; idempotent): documents are JSON rows in `site_content`; each collection has its own table (`id, slug, title, data LONGTEXT JSON, sort_order, is_active`); plus `contact_inquiries`, `media`, `admin_users`.
- `src/lib/db.ts` — mysql2 pool from `DATABASE_URL` (only `mysql://`) or `DB_*`; `isDbConfigured()` gates every call; `describeDbError` maps errors to friendly messages.
- `src/lib/content.ts` — server getters for pages (`getDoc`, `getCollection`, `getProducts`, `getProductBySlug`, `getLayoutData`), wrapped in `unstable_cache` tag `content`. On any DB problem they return defaults; errors are thrown *inside* the cache so a fallback is never cached. Admin writes call `revalidateContent()` (tag + layout path). Pages use `revalidate = 300`.
- Public components receive content as props from server pages — don't import content from config in components.
- Admin API (`src/app/api/admin/*`, helpers in `src/lib/api.ts`, data access in `src/lib/admin/*`): responses are `{ ok: true, data }` or `{ ok: false, error: { code, message, fields? } }` (field keys are dotted paths). Use `handleError` so DB errors become 503 / 409 / 422 with readable messages. Every route calls `requireAdmin` even though `src/middleware.ts` also guards `/admin` + `/api/admin` (public: auth login/logout/status/setup).
- Auth: jose HS256 JWT in httpOnly cookie (`src/lib/authToken.ts`, 8h, carries `role`), bcrypt cost 12, first admin (a `super_admin`) created via `/admin/login` when `admin_users` is empty, in-memory rate limits (`src/lib/rateLimit.ts`). Roles: `super_admin` (content + all branches + users) and `staff` (billing for one `branch_id`). The middleware uses the JWT role only for routing (staff → `/billing`); `requireUser()` / `requireAdmin()` in `src/lib/api.ts` re-load the user from the DB on every call (disabled/deleted → 401, staff on admin routes → 403). Server pages use `currentUser()` / `currentAdmin()` from `src/lib/admin/currentUser.ts`.
- SEO: every page document has a `seo` group (title, description, keywords — `seo()` in `fields.ts`), products have an optional one; pages build metadata with `seoMetadata()` from `src/lib/seo.ts`, and `settings.seo` is the home/site-wide default. Non-home pages start with `components/ui/PageBanner.tsx` (half-screen banner; image from the page's `hero.image`, product `bannerImage` → `productsPage.detail.banner`).
- Contact form: only name + phone are required (email/message optional; name stored in `first_name`).
- Uploads: `UPLOAD_DIR` (default `storage/uploads`, git-ignored), served by `src/app/media/[...path]/route.ts`; type sniffed from magic bytes, no SVG.
- Admin UI (`src/components/admin/`): pages lazy-load their editors with `next/dynamic` + skeletons; client calls go through `api()` in `components/admin/api.ts` (throws `AdminApiError`, redirects on 401). `DocEditor` / `CollectionManager` / `ItemEditor` render forms generically from the registry via `fields/FieldInput.tsx`.

Product copy deliberately makes no invented claims (features only describe where each feed sits in the water). Strings marked `[Client to confirm]` and contact details in the defaults are placeholders; don't write new product claims. Never commit `.env` or DB dumps (`*.sql` except `database/schema.sql` is git-ignored).

### Billing (branch counter)

- Tables (`database/schema.sql`; old DBs import `database/upgrade-2026-12-billing.sql` once): `customers` (unique normalized 10-digit `phone`), `sales` (customer snapshot, totals, payment, FKs to `branches`/`customers` ON DELETE RESTRICT — a branch with bills can't be deleted → 409), `sale_items` (cascade), `bill_counters` (per branch+year → bill no `RF{branch}-{year}-{00001}`). Branches are the CMS `branches` collection rows. A missing column maps to `DB_SCHEMA_OUTDATED` in `describeDbError`.
- `src/lib/billing/repo.ts` is the only data access (transactions via `Tx` from `db.ts`); every function takes the `AppUser` and scopes by branch server-side (`readScope`). Staff see only their branch's bills/history; an exact phone match from another branch returns the customer profile only. Staff can edit bills, only super admins delete.
- `src/lib/billing/shared.ts` is client-safe (types, `PAYMENT_MODES`, `computeTotals` in integer paise, `formatMoney`). Server recomputes totals; never trust client totals. "Today" uses `BILLING_TIMEZONE` (default Asia/Kolkata).
- Billing v2 (`database/upgrade-2026-12b-billing-v2.sql`): `sales.brand` (`rupa`/`rk`, `BRANDS`; bill counter per brand → `RF…`/`RK…` prefixes, custom/renamable `bill_no`), optional `customers.phone` (NULL, still unique) + `photo` (`/media/…` from `POST /api/billing/upload`), `billing_products` (feed types) + `stock_moves` in `src/lib/billing/catalogue.ts` (stock = moves − `sale_items.product_id` bags, computed live, so bill edits/deletes need no stock bookkeeping), `sale_payments` + `sales.initial_paid`/`interest_rate`. `creditLedger()` in `shared.ts` rebuilds interest/payments from source data (monthly % on the unpaid balance by the bill's `sales.interest_method` — `INTEREST_METHODS`: simple / compound on each anniversary, calendar on the 1st with a pro-rated first month, daily = days/30; added by `upgrade-2026-12c-interest-method.sql`, default `billing.defaultInterestMethod`; a charge is due on its date (a payment that day includes it); payments clear interest first); `syncPaid()` in `repo.ts` stores `amount_paid = initial_paid + principal paid` after every bill/payment change and rejects overpayment, so SQL `total − amount_paid` stays the principal due. Card is no longer offered (`COUNTER_MODES`) but still valid for old bills. Bill letterhead/GSTIN/stamp come from the `billing` CMS doc (Admin → Bill settings); branch `billAddress`/`signature` from the branches collection. The printable bill is `components/billing/BillDocument.tsx`; PDF download (`pdf.ts`) lazy-loads `html-to-image` + `jspdf`.
- API `src/app/api/billing/*` (meta, stats, customers, sales, sales/[id]/payment, sales/export CSV) follows the same `{ ok, data }` contract. UI in `src/components/billing/`; the admin and billing UIs share `src/components/dashboard/` (Shell, LoginScreen, inputs, the custom `Dropdown` — use it instead of native `<select>`; `InfoTip` and coloured `Badge` pills live in `admin/ui.tsx`; neutral `dash-*` colour tokens from `globals.css`, no brand blue in the dashboards; SQL must also run on MariaDB, so don't use a SELECT alias of an aggregate inside an ORDER BY/HAVING expression; Inter via `next/font` as `font-ui`, loaded only in the admin/billing layouts — the public site keeps its own fonts).

### Tuning lives in config

- `src/config/story.ts` — beat lengths (`BEATS`, in vh, desktop + mobile), camera keyframes (`CAMERA_KEYS`), world anchors (`WORLD`)
- `src/lib/quality.ts` — every per-device count/resolution used by the 3D scene (fish, pellets, particles, segments, DPR)
- `tailwind.config.ts` — brand palette and fonts

### Scroll → 3D bridge (no React state on the hot path)

Three plain mutable module-level objects carry all per-frame state. None of them trigger React renders, and that is intentional — don't move this into `useState`/context/a store with subscriptions.

- `story` (`src/lib/storyStore.ts`) — `progress` 0..1 written by GSAP; `ranges` per beat; `version` bumped when ranges are re-measured; `cameraY`, `underwater`, `inView`, `reducedMotion`.
- `feed` (`src/components/3d/feedState.ts`) — pellet pools (typed arrays: `pos`, `alive`, `edible`, `settled`), sinking cloud centre, surface ripple events. Pellet components write, fish/shrimp read targets and mark pellets eaten.
- `pondUniforms` (`src/components/3d/pondMaterial.ts`) — shared shader uniform objects; setting `.value` once per frame updates every patched material.

Flow:

1. `useStoryScroll` creates one ScrollTrigger over the story container that scrubs `story.progress`, plus a per-panel fade timeline for each `[data-panel]`.
2. `measureRanges` reads the `[data-beat]` sections' DOM offsets and converts them to global progress ranges (a beat starts when its section top hits mid-viewport). It bails out unless the number of `[data-beat]` sections equals `BEATS.length`, so adding or removing a beat means updating `BeatId`/`BEATS` in `config/story.ts`, the section in `StoryBeats.tsx`, and `StoryExperience.tsx` together.
3. `CameraController` converts beat-relative keyframes to global progress with `beatGlobal` (rebuilt when `story.version` changes), samples a Catmull-Rom spline, and applies frame-rate-independent damping.
4. Everything else in the scene reads `beatLocal(id)` inside `useFrame` to scrub or switch behaviour.
5. `UnderwaterEnvironment` is the single per-frame writer of `story.underwater`, `pondUniforms.uPondUnder`/`uPondTime`, and `feed.clock`.

Camera keyframes are authored per beat (`at` = 0..1 within the beat), so section heights can be retuned without re-authoring the path.

### Couplings that must be kept in sync by hand

- **Wave height** is implemented twice in `src/lib/pondMath.ts`: `waveHeight()` in TS and `WAVE_GLSL` generated from the same wave table. Floating pellets ride the CPU version while the surface renders the GPU one; change the table `W`, not one side.
- **Sinking pellet depth** (`DEPTH_CURVE` in `SinkingPellets.tsx`) is matched to the `sinking` camera look targets in `CAMERA_KEYS`. Retuning either without the other separates the camera from the feed cloud.
- **Floating-feed boat scene** (`FeedingBoat.tsx`, `Farmer.tsx`, `FloatingPellets.tsx`): layout is `BOAT` and timing is `FLOAT_FEED` in `config/story.ts`. The farmer's arm keyframes and the pellets both read `FLOAT_FEED` (`grabAt` / `releaseAt`), and pellets are carried in / released from `feed.hand`, which `Farmer` writes each frame — so `FeedingBoat` must stay mounted before `FloatingPellets` in `PondScene`. The sack mouth the hand reaches for is derived from `BOAT.farmer` / `BOAT.bag`; moving either changes arm reach (two-bone IK clamps at full extension). The floating `CAMERA_KEYS` are aimed at the boat.
- **`WORLD` anchors** are used by terrain (`terrainHeight` flattens a pad under the feeding tray), the net, pellets, fish school centres and camera keys.
- **Layout is deterministic**: placement uses seeded `mulberry32`, not `Math.random`.

### Scene conventions

- One coordinate system, water surface at y = 0, floor around y = −13; the camera travels through it with no scene switches.
- Materials are `MeshStandardMaterial` patched via `patchPondMaterial` (`onBeforeCompile`), which injects optional vertex deformation, caustics and above-water depth tinting while keeping stock PBR lighting. Prefer patching over writing a new `ShaderMaterial`. The program cache key is derived from the lengths of the injected GLSL strings, so two different patches with identical lengths would collide.
- Fish and shrimp are procedural meshes built with `geometry/MeshBuilder.ts`. The swim shaders require head on +Z and the `aBody` (0 head → 1 tail) and `aPart` vertex attributes; any replacement GLB must provide them.
- Performance budget: one instanced draw call per fish school / pellet group / plant field, two lights, no shadow maps, no render targets (water reflection/refraction are analytic), fog for depth. Keep new scene content instanced and sized from `QualitySettings`.
- `PondScene` is loaded with `next/dynamic` (`ssr: false`) from `StoryExperience`; a CSS gradient poster shows until `ReadySignal` fires. The render loop stops (`frameloop="never"`) when the story container leaves the viewport.
- Product bags below the story use a separate shared canvas (`ProductShowcaseCanvas`, drei `<View>`).

### 3D vs fallback

`useExperienceMode` picks `"3d"` or `"fallback"`: no WebGL, `prefers-reduced-motion`, `?mode=fallback`, or a WebGL context loss all skip the 3D scene, and the scroll video carries the whole story. All story content is semantic HTML in `StoryBeats.tsx` layered over the pinned canvas, never 3D text, so it must stay meaningful in both modes.

## Placeholder assets

Packaging images are set per product in the admin (`packagingImage`); without one, a canvas-generated bag texture labelled "PLACEHOLDER" (`src/lib/placeholderPackaging.ts`) is rendered.
