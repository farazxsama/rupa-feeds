import {
  boolean,
  color,
  email,
  group,
  image,
  link,
  list,
  number,
  repeater,
  select,
  seo,
  slug,
  tel,
  text,
  textarea,
  url,
  video,
  type Field,
} from "./fields";
import { SOCIAL_PLATFORMS, type CollectionMap, type CollectionName, type DocKey, type DocMap } from "./types";
import { defaultDocs } from "./defaults/documents";
import { INTEREST_METHODS } from "@/lib/billing/shared";
import { defaultProducts } from "./defaults/products";
import { defaultBranches, defaultCertifications, defaultGallery, defaultTestimonials, defaultVideos } from "./defaults/collections";

/**
 * CONTENT REGISTRY
 * ------------------------------------------------------------------
 * Single source of truth for what the admin can edit. Each document /
 * collection has: its fields (form + validation), its built-in default and
 * the public pages it appears on (refreshed after a save).
 * Shared by client and server — keep it free of server-only imports.
 */

const bannerImage = (key = "image", label = "Banner image") => image(key, label, { help: "Background photo of the half-screen banner at the top of the page. Use a wide photo (at least 1600 px)." });

const hero = () =>
  group("hero", "Page banner", [
    bannerImage(),
    text("eyebrow", "Small heading (eyebrow)", { max: 60 }),
    text("title", "Title", { required: true, max: 140 }),
    textarea("body", "Intro text", { rows: 3, max: 600 }),
  ]);

/* ------------------------------- documents ------------------------------- */

export interface DocDef<K extends DocKey = DocKey> {
  key: K;
  label: string;
  description: string;
  fields: Field[];
  defaults: DocMap[K];
  /** Public paths that show this content. "*" = every page. */
  paths: string[];
}

export const DOCS: { [K in DocKey]: DocDef<K> } = {
  settings: {
    key: "settings",
    label: "Site settings",
    description: "Brand, navigation, footer, social links, floating call / WhatsApp buttons and default SEO.",
    paths: ["*"],
    defaults: defaultDocs.settings,
    fields: [
      text("brand", "Brand name", { required: true, max: 60, help: "Used in page titles, alt text and the copyright line." }),
      text("wordmark", "Logo text", { required: true, max: 40, help: "Shown next to the logo image in the header and footer." }),
      text("headerTagline", "Header tagline", { max: 40, help: "Shown beside the logo in the header, in the same see-through style as the big footer text. Leave empty to hide." }),
      image("logoImage", "Logo image", { required: true }),
      repeater("nav", "Main menu", "menu link", [text("label", "Label", { required: true, max: 40 }), url("href", "Link", { required: true })], {
        titleKey: "label",
        maxItems: 8,
        help: "The link pointing to /products automatically gets a dropdown with every active product.",
      }),
      link("navCta", "Header button", { required: true }),
      group("footer", "Footer", [
        textarea("tagline", "Short description", { rows: 2, max: 300 }),
        text("note", "Copyright note", { max: 120, help: "Shown after “© year brand.”" }),
        repeater("contacts", "Contact lines", "contact line", [text("label", "Label", { required: true, max: 30, help: "Use “Email” or “Phone” so the right icon and link are used." }), text("value", "Value", { required: true, max: 120 })], {
          titleKey: "label",
          maxItems: 6,
        }),
      ]),
      repeater(
        "socials",
        "Social media links",
        "social link",
        [select("platform", "Platform", SOCIAL_PLATFORMS.map((p) => ({ value: p, label: p })), { required: true }), url("url", "Profile URL", { required: true })],
        { titleKey: "platform", maxItems: 8, help: "Shown in the footer and on the About page." }
      ),
      group("floating", "Floating contact buttons", [
        boolean("showCall", "Show the call button"),
        tel("tel", "Call number"),
        boolean("showWhatsapp", "Show the WhatsApp button"),
        url("whatsapp", "WhatsApp link", { help: "Format: https://wa.me/91XXXXXXXXXX" }),
      ]),
      group(
        "seo",
        "Home page SEO (also the site-wide default)",
        [
          text("title", "Meta title", { required: true, max: 80, help: "Home page title; other pages fall back to it." }),
          textarea("description", "Meta description", { rows: 2, max: 300 }),
          textarea("keywords", "Meta keywords", { rows: 2, max: 500, help: "Comma-separated. Used on every page that has no keywords of its own." }),
        ],
        { help: "Each page has its own SEO block too (Pages → … → Search engines)." }
      ),
    ],
  },

  home: {
    key: "home",
    label: "Home page",
    description: "Hero, story captions, product overview heading and the closing call-to-action.",
    paths: ["/"],
    defaults: defaultDocs.home,
    fields: [
      group("hero", "Hero (opening screen)", [
        text("eyebrow", "Small heading (eyebrow)", { max: 60 }),
        text("title", "Headline", { required: true, max: 120 }),
        textarea("body", "Intro text", { rows: 2, max: 400 }),
        link("primaryCta", "Primary button", { required: true }),
        link("secondaryCta", "Secondary button"),
        text("scrollHint", "Scroll hint", { max: 60 }),
        image("image", "Background image (desktop)", { required: true, help: "Wide 16:9 photo. Keep the left side calm — the headline sits there." }),
        image("imageMobile", "Background image (mobile)", { help: "Portrait photo. Falls back to the desktop image." }),
      ]),
      group("dive", "Story: “below the surface” caption", [text("eyebrow", "Small heading", { max: 60 }), textarea("body", "Text", { rows: 2, max: 300 })]),
      group("brandReturn", "Story: closing brand message", [
        text("kicker", "Small heading", { max: 60 }),
        text("title", "Title", { max: 120 }),
        textarea("body", "Text", { rows: 2, max: 300 }),
      ]),
      group("overview", "“Our feeds” section heading", [
        text("eyebrow", "Small heading", { max: 60 }),
        text("title", "Title", { required: true, max: 120 }),
        textarea("body", "Text", { rows: 2, max: 400 }),
      ]),
      group("finalCta", "Closing call-to-action", [
        text("kicker", "Small heading", { max: 60 }),
        text("title", "Title", { required: true, max: 120 }),
        textarea("body", "Text", { rows: 2, max: 400 }),
        link("primary", "Primary button", { required: true }),
        link("secondary", "Secondary button"),
        image("image", "Side image", { help: "Product bag shown on large screens. Leave empty to hide." }),
      ]),
    ],
  },

  about: {
    key: "about",
    label: "About page",
    description: "Hero video, introduction, why farmers choose Rupa, quick links, values and social section.",
    paths: ["/about"],
    defaults: defaultDocs.about,
    fields: [
      seo(),
      hero(),
      video("heroVideo", "Banner video", { help: "Optional. MP4, muted and looping; plays behind the banner text instead of the banner image." }),
      image("heroPoster", "Banner video poster", { help: "Shown while the video loads." }),
      group("intro", "Introduction", [
        text("eyebrow", "Small heading", { max: 60 }),
        text("title", "Title", { required: true, max: 140 }),
        list("paragraphs", "Paragraphs", { itemLabel: "paragraph", multiline: true, required: true }),
        image("image", "Image"),
        text("imageLabel", "Image description", { max: 120, help: "Alt text for the image." }),
      ]),
      group("why", "Why farmers choose us", [
        text("kicker", "Small heading", { max: 60 }),
        text("title", "Title", { max: 140 }),
        list("points", "Points", { itemLabel: "point", maxItems: 12 }),
        textarea("closing", "Closing paragraph", { rows: 3 }),
        textarea("motto", "Mission line", { rows: 2, max: 300 }),
      ]),
      repeater(
        "quickLinks",
        "Quick link cards",
        "card",
        [text("title", "Title", { required: true, max: 60 }), textarea("body", "Text", { rows: 3, max: 400 }), text("cta", "Link text", { max: 60 }), url("href", "Link", { required: true })],
        { titleKey: "title", maxItems: 4 }
      ),
      group("values", "Core values", [
        text("title", "Section title", { max: 80 }),
        repeater(
          "items",
          "Values",
          "value",
          [
            select("icon", "Icon", [
              { value: "trophy", label: "Trophy" },
              { value: "handshake", label: "Handshake" },
              { value: "bulb", label: "Light bulb" },
              { value: "leaf", label: "Leaf" },
              { value: "shield", label: "Shield" },
              { value: "users", label: "People" },
            ]),
            text("title", "Title", { required: true, max: 60 }),
            textarea("body", "Text", { rows: 2, max: 300 }),
          ],
          { titleKey: "title", maxItems: 6 }
        ),
      ]),
      group("social", "Social media section", [text("title", "Title", { max: 80 }), textarea("body", "Text", { rows: 2, max: 300 })], {
        help: "The links themselves are edited in Site settings → Social media links.",
      }),
    ],
  },

  contact: {
    key: "contact",
    label: "Contact page",
    description: "Address, emails, phone numbers, contact form wording, dealer network, hours and map.",
    paths: ["/contact"],
    defaults: defaultDocs.contact,
    fields: [
      seo(),
      hero(),
      group("address", "Address", [text("title", "Card title", { max: 60 }), list("lines", "Address lines", { itemLabel: "line", required: true, maxItems: 6 })]),
      list("emails", "Email addresses", { itemLabel: "email", maxItems: 5 }),
      repeater("phones", "Phone numbers", "phone number", [text("label", "Shown as", { required: true, max: 40 }), tel("tel", "Number to dial", { required: true })], {
        titleKey: "label",
        maxItems: 5,
      }),
      group("form", "Contact form", [
        text("kicker", "Small heading", { max: 60 }),
        text("title", "Title", { max: 100 }),
        textarea("body", "Text", { rows: 2, max: 300 }),
        textarea("success", "Message after sending", { rows: 2, max: 300 }),
        textarea("failure", "Message if sending fails", { rows: 2, max: 300 }),
      ]),
      group("dealers", "Dealer network card", [text("title", "Title", { max: 80 }), textarea("body", "Text", { rows: 3, max: 500 })]),
      group("hours", "Business hours", [
        text("title", "Title", { max: 60 }),
        repeater("rows", "Rows", "row", [text("days", "Days", { required: true, max: 60 }), text("time", "Hours", { required: true, max: 60 })], { titleKey: "days", maxItems: 8 }),
      ]),
      group("map", "Map", [
        text("kicker", "Small heading", { max: 60 }),
        text("title", "Title", { max: 80 }),
        url("embedSrc", "Google Maps embed URL", { help: "Google Maps → Share → Embed a map → copy only the src=\"…\" URL." }),
      ]),
    ],
  },

  branchesPage: {
    key: "branchesPage",
    label: "Branches page",
    description: "Headings and call-to-action of the branches page. The branches themselves are a separate list.",
    paths: ["/branches"],
    defaults: defaultDocs.branchesPage,
    fields: [
      seo(),
      hero(),
      group("list", "Branch list heading", [text("kicker", "Small heading", { max: 60 }), text("title", "Title", { max: 100 })]),
      group("cta", "Call-to-action", [text("title", "Title", { max: 120 }), textarea("body", "Text", { rows: 2, max: 300 }), link("button", "Button")]),
    ],
  },

  galleryPage: {
    key: "galleryPage",
    label: "Gallery page",
    description: "Headings of the gallery page. Photos are managed in Gallery photos.",
    paths: ["/gallery"],
    defaults: defaultDocs.galleryPage,
    fields: [seo(), hero()],
  },

  productsPage: {
    key: "productsPage",
    label: "Products page",
    description: "Products listing page copy and the shared text of every product detail page.",
    paths: ["/products", "/products/[slug]"],
    defaults: defaultDocs.productsPage,
    fields: [
      seo(),
      group("hero", "Page banner", [
        bannerImage(),
        text("eyebrow", "Small heading", { max: 60 }),
        text("title", "Title", { required: true, max: 120 }),
        textarea("body", "Intro text", { rows: 2, max: 400 }),
        text("primaryLabel", "“View feeds” button text", { max: 40 }),
        link("secondary", "Second button"),
      ]),
      group("range", "Product grid heading", [text("kicker", "Small heading", { max: 60 }), text("title", "Title", { max: 120 })]),
      group("about", "About the range", [
        text("kicker", "Small heading", { max: 60 }),
        text("title", "Title", { max: 140 }),
        list("paragraphs", "Paragraphs", { itemLabel: "paragraph", multiline: true }),
        textarea("motto", "Highlighted line", { rows: 2, max: 300 }),
        list("points", "Points", { itemLabel: "point", maxItems: 12 }),
      ]),
      group("cta", "Call-to-action", [text("title", "Title", { max: 120 }), textarea("body", "Text", { rows: 2, max: 300 }), link("button", "Button")]),
      group("detail", "Product detail pages (shared)", [
        bannerImage("banner", "Default banner image for product pages"),
        text("relatedKicker", "Related products: small heading", { max: 60 }),
        text("relatedTitle", "Related products: title", { max: 120 }),
        text("ctaTitle", "Call-to-action title", { max: 120, help: "{name} is replaced by the product name." }),
        textarea("ctaBody", "Call-to-action text", { rows: 2, max: 300 }),
      ]),
    ],
  },

  sections: {
    key: "sections",
    label: "Shared sections",
    description: "Headings of the certifications, videos and testimonials bands shown above the footer.",
    paths: ["*"],
    defaults: defaultDocs.sections,
    fields: [
      group("certifications", "Certifications band", [
        boolean("show", "Show this section"),
        text("kicker", "Small heading", { max: 60 }),
        text("title", "Title", { max: 100 }),
        textarea("body", "Text", { rows: 3, max: 600 }),
      ]),
      group("videos", "Videos band", [boolean("show", "Show this section"), text("kicker", "Small heading", { max: 60 }), text("title", "Title", { max: 100 })]),
      group("testimonials", "Testimonials band", [boolean("show", "Show this section"), text("kicker", "Small heading", { max: 60 }), text("title", "Title", { max: 100 })]),
    ],
  },

  billing: {
    key: "billing",
    label: "Bill settings",
    description: "Brand names, GSTIN, logos and stamps printed on counter bills (Rupa Feeds and RK Feeds). Branch signatures are set per branch under Lists → Branches.",
    paths: [],
    defaults: defaultDocs.billing,
    fields: [
      text("title", "Bill heading", { required: true, max: 40, help: "Printed in the middle of the bill, e.g. Bill of Supply." }),
      text("signatoryLabel", "Text under the signature", { max: 60 }),
      text("footer", "Footer line", { max: 160 }),
      select("defaultInterestMethod", "Default interest method for credit bills", INTEREST_METHODS.map((m) => ({ value: m.value, label: m.label })), {
        help: "Pre-selected on new credit bills; the counter can change it per bill. Changing it here doesn't change bills already made.",
      }),
      group("rupa", "Rupa Feeds bills", [
        text("name", "Brand name on the bill", { required: true, max: 60 }),
        text("tagline", "Tagline under the name", { max: 80 }),
        text("gstin", "GSTIN", { max: 20, help: "Printed under the branch address on every Rupa Feeds bill." }),
        image("logo", "Logo", { help: "Shown at the top left of the bill. A transparent PNG works best." }),
        image("stamp", "Company stamp", { help: "Optional. A scan of the round stamp (transparent PNG). Without one, a printed seal with the brand name is used." }),
      ]),
      group("rk", "RK Feeds bills", [
        text("name", "Brand name on the bill", { required: true, max: 60 }),
        text("tagline", "Tagline under the name", { max: 80 }),
        text("gstin", "GSTIN", { max: 20, help: "Printed under the branch address on every RK Feeds bill." }),
        image("logo", "Logo", { help: "Shown at the top left of the bill. A transparent PNG works best." }),
        image("stamp", "Company stamp", { help: "Optional. A scan of the round stamp (transparent PNG). Without one, a printed seal with the brand name is used." }),
      ]),
    ],
  },
};

export const DOC_KEYS = Object.keys(DOCS) as DocKey[];
export const isDocKey = (k: string): k is DocKey => k in DOCS;

/* ------------------------------ collections ------------------------------ */

// Product fields are long; defined separately and grouped into tabs by the editor.
const PRODUCT_CODES = [
  { value: "floating", label: "Floating feed (surface)" },
  { value: "sinking", label: "Sinking feed (water column)" },
  { value: "polyculture", label: "Polyculture (fish + shrimp)" },
  { value: "other", label: "Other" },
];

export const PRODUCT_TABS: { label: string; keys: string[] }[] = [
  { label: "Basics", keys: ["name", "slug", "code", "zone", "tagline", "accent"] },
  { label: "Images", keys: ["image", "imageAlt", "bannerImage", "packagingImage"] },
  { label: "Home page", keys: ["homeCardText", "storyText", "features", "indicators"] },
  { label: "Detail page", keys: ["intro", "summary", "specs", "overview", "variants"] },
  { label: "Benefits & use", keys: ["benefits", "how", "species", "why"] },
  { label: "SEO", keys: ["seo"] },
];

const productFields: Field[] = [
  text("name", "Product name", { required: true, max: 80 }),
  slug("slug", "URL slug", { required: true, help: "Page address: /products/<slug>. Lowercase letters, numbers and hyphens." }),
  select("code", "Feed type", PRODUCT_CODES, { help: "Picks the zone icon and which product the homepage story features." }),
  text("zone", "Feeding zone label", { max: 60 }),
  text("tagline", "Tagline", { max: 120 }),
  color("accent", "Accent colour", { help: "Used for the generated placeholder bag." }),
  image("image", "Product image", { required: true, help: "Bag photo on a white background." }),
  text("imageAlt", "Image description (alt text)", { max: 200 }),
  image("bannerImage", "Page banner image", { help: "Background of this product page's banner. Leave empty to use the default from Products page → Product detail pages." }),
  image("packagingImage", "3D bag artwork", { help: "Front-on bag photo used for the rotating 3D bag on the home page. Leave empty to generate a placeholder." }),
  textarea("homeCardText", "Home page card text", { rows: 2, max: 300 }),
  textarea("storyText", "Story panel text", { rows: 2, max: 300, help: "Shown on the homepage scroll story (floating feed only)." }),
  list("features", "Story panel bullet points", { itemLabel: "point", maxItems: 8 }),
  list("indicators", "Story chips", { itemLabel: "chip", maxItems: 4, help: "Short labels like Fish / Shrimp." }),
  textarea("intro", "Intro (hero & listing)", { required: true, rows: 3, max: 600 }),
  textarea("summary", "Short summary (related products)", { rows: 2, max: 300 }),
  repeater("specs", "Key figures", "figure", [text("label", "Label", { required: true, max: 40 }), text("value", "Value", { required: true, max: 60 })], {
    titleKey: "label",
    maxItems: 8,
    help: "The first two also appear on the products page cards.",
  }),
  group("overview", "Overview", [text("title", "Title", { max: 140 }), list("paragraphs", "Paragraphs", { itemLabel: "paragraph", multiline: true })]),
  group("variants", "Formulations (optional)", [
    text("title", "Title", { max: 100 }),
    repeater(
      "items",
      "Formulations",
      "formulation",
      [text("name", "Name", { required: true, max: 100 }), textarea("summary", "Summary", { rows: 2, max: 400 }), list("points", "Points", { itemLabel: "point", maxItems: 10 })],
      { titleKey: "name", maxItems: 6 }
    ),
  ]),
  group("benefits", "Key benefits", [
    text("title", "Title", { max: 100 }),
    repeater("items", "Benefits", "benefit", [text("title", "Benefit", { required: true, max: 100 }), textarea("body", "Explanation (optional)", { rows: 2, max: 400 })], {
      titleKey: "title",
      maxItems: 12,
    }),
  ]),
  group("how", "How it works", [
    text("title", "Title", { max: 100 }),
    textarea("intro", "Intro", { rows: 2, max: 500 }),
    repeater("steps", "Steps", "step", [text("title", "Title", { required: true, max: 100 }), textarea("body", "Text", { rows: 2, max: 400 })], { titleKey: "title", maxItems: 6 }),
  ]),
  group("species", "Suitable species", [
    text("title", "Title", { max: 100 }),
    textarea("intro", "Intro", { rows: 2, max: 400 }),
    list("list", "Species", { itemLabel: "species", maxItems: 24 }),
    textarea("note", "Note", { rows: 2, max: 500 }),
  ]),
  group("why", "Why choose", [text("title", "Title", { max: 100 }), textarea("body", "Text", { rows: 3, max: 800 }), list("points", "Points", { itemLabel: "point", maxItems: 10 })]),
  seo({ required: false, label: "Search engines (SEO) for this product page" }),
];


export interface CollectionDef<N extends CollectionName = CollectionName> {
  name: N;
  /** MySQL table (see database/schema.sql). */
  table: string;
  label: string;
  singular: string;
  description: string;
  fields: Field[];
  defaults: CollectionMap[N][];
  /** Field shown as the row title in lists. */
  titleKey: keyof CollectionMap[N] & string;
  subtitleKey?: keyof CollectionMap[N] & string;
  imageKey?: keyof CollectionMap[N] & string;
  /** Field stored in the unique `slug` column. */
  slugKey?: keyof CollectionMap[N] & string;
  paths: string[];
}

export const COLLECTIONS: { [N in CollectionName]: CollectionDef<N> } = {
  products: {
    name: "products",
    table: "products",
    label: "Products",
    singular: "product",
    description: "Feeds shown on the home page, the products page, product detail pages, menu and footer.",
    titleKey: "name",
    subtitleKey: "zone",
    imageKey: "image",
    slugKey: "slug",
    paths: ["*"],
    defaults: defaultProducts,
    fields: productFields,
  },
  branches: {
    name: "branches",
    table: "branches",
    label: "Branches",
    singular: "branch",
    description: "Branch cards with address, phone, email and map on the branches page.",
    titleKey: "name",
    subtitleKey: "address",
    paths: ["/branches"],
    defaults: defaultBranches,
    fields: [
      text("name", "Branch name", { required: true, max: 100 }),
      textarea("address", "Address", { required: true, rows: 2, max: 400 }),
      text("phoneLabel", "Phone (shown as)", { max: 40 }),
      tel("phoneTel", "Phone (number to dial)"),
      email("email", "Email"),
      url("mapSrc", "Google Maps embed URL", { help: "Google Maps → Share → Embed a map → copy only the src=\"…\" URL." }),
      textarea("billAddress", "Full address on bills", { rows: 3, max: 400, help: "Complete address printed on this branch's bills (with PIN code). Leave empty to use the address above." }),
      image("signature", "Signature on bills", { help: "Scan of the branch's authorised signature (transparent PNG works best). Printed above “Authorised Signatory” on this branch's bills." }),
    ],
  },
  testimonials: {
    name: "testimonials",
    table: "testimonials",
    label: "Testimonials",
    singular: "testimonial",
    description: "Customer reviews in the “What our customers say” band.",
    titleKey: "name",
    subtitleKey: "quote",
    paths: ["*"],
    defaults: defaultTestimonials,
    fields: [
      text("name", "Customer name", { required: true, max: 80 }),
      text("place", "Place", { max: 80 }),
      textarea("quote", "Review", { required: true, rows: 4, max: 800 }),
      number("stars", "Star rating", { min: 1, max: 5, required: true }),
    ],
  },
  certifications: {
    name: "certifications",
    table: "certifications",
    label: "Certifications",
    singular: "certification",
    description: "Certificate badges in the scrolling certifications band.",
    titleKey: "name",
    subtitleKey: "detail",
    imageKey: "image",
    paths: ["*"],
    defaults: defaultCertifications,
    fields: [
      text("name", "Name", { required: true, max: 80 }),
      text("detail", "Detail", { max: 160 }),
      image("image", "Logo / certificate image"),
    ],
  },
  videos: {
    name: "videos",
    table: "videos",
    label: "YouTube videos",
    singular: "video",
    description: "YouTube videos in the “Watch Rupa Feeds in action” band.",
    titleKey: "title",
    subtitleKey: "url",
    paths: ["*"],
    defaults: defaultVideos,
    fields: [
      text("title", "Title", { required: true, max: 120 }),
      url("url", "YouTube link", { required: true, help: "Any YouTube link: watch, youtu.be, Shorts or embed." }),
    ],
  },
  gallery: {
    name: "gallery",
    table: "gallery_images",
    label: "Gallery photos",
    singular: "photo",
    description: "Photos on the gallery page. The grid has three columns; “wide” photos take two.",
    titleKey: "title",
    subtitleKey: "category",
    imageKey: "src",
    paths: ["/gallery"],
    defaults: defaultGallery,
    fields: [
      image("src", "Photo", { required: true }),
      text("title", "Title", { required: true, max: 120 }),
      text("category", "Category", { max: 40 }),
      text("alt", "Image description (alt text)", { required: true, max: 250 }),
      select("width", "Width on large screens", [
        { value: "standard", label: "Standard (1 column)" },
        { value: "wide", label: "Wide (2 columns)" },
      ]),
      select("height", "Height", [
        { value: "tall", label: "Tall" },
        { value: "compact", label: "Compact" },
      ]),
    ],
  },
};

export const COLLECTION_NAMES = Object.keys(COLLECTIONS) as CollectionName[];
export const isCollectionName = (n: string): n is CollectionName => n in COLLECTIONS;
