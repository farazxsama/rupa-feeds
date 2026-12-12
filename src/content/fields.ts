/**
 * FIELD SCHEMAS
 * ------------------------------------------------------------------
 * Every editable document / collection item is described by a list of
 * fields. The same description drives
 *   - the admin form (components/admin/fields/FieldInput.tsx), and
 *   - server-side validation of what the admin saves (`coerce`), and
 *   - reading stored JSON back safely (`fill`), falling back to defaults for
 *     anything missing or malformed.
 * Plain data only — this module is shared by client and server code.
 */

interface BaseField {
  key: string;
  label: string;
  help?: string;
  required?: boolean;
  placeholder?: string;
  /** Span the full width of the form grid. Textareas, lists, groups and repeaters always do. */
  wide?: boolean;
}

export type TextKind = "text" | "textarea" | "url" | "email" | "tel" | "color" | "image" | "video" | "slug";

export interface TextField extends BaseField {
  type: TextKind;
  max?: number;
  rows?: number;
}
export interface NumberField extends BaseField {
  type: "number";
  min?: number;
  max?: number;
}
export interface BooleanField extends BaseField {
  type: "boolean";
}
export interface SelectField extends BaseField {
  type: "select";
  options: { value: string; label: string }[];
}
/** A list of plain strings (paragraphs, bullet points, …). */
export interface ListField extends BaseField {
  type: "list";
  itemLabel?: string;
  multiline?: boolean;
  maxItems?: number;
}
export interface GroupField extends BaseField {
  type: "group";
  fields: Field[];
}
/** A list of objects that all share the same sub-fields. */
export interface RepeaterField extends BaseField {
  type: "repeater";
  fields: Field[];
  itemLabel: string;
  /** Sub-field shown as the collapsed item's title. */
  titleKey?: string;
  maxItems?: number;
}

export type Field = TextField | NumberField | BooleanField | SelectField | ListField | GroupField | RepeaterField;

export type FieldErrors = Record<string, string>;

const DEFAULT_MAX: Partial<Record<TextKind, number>> = {
  text: 300,
  textarea: 5000,
  url: 2000,
  image: 1000,
  video: 1000,
  email: 254,
  tel: 30,
  color: 9,
  slug: 120,
};

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const toStr = (v: unknown): string => (typeof v === "string" ? v : typeof v === "number" ? String(v) : "");

/** Internal links (/x, #x), web links and mailto/tel links. */
const LINK_RE = /^(\/|#|https?:\/\/|mailto:|tel:)/i;
const ASSET_RE = /^(\/|https?:\/\/)/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const COLOR_RE = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TEL_RE = /^[\d\s+()-]+$/;

function checkText(f: TextField, v: string): string | null {
  if (!v) return f.required ? `${f.label} is required.` : null;
  const max = f.max ?? DEFAULT_MAX[f.type] ?? 300;
  if (v.length > max) return `${f.label} must be at most ${max} characters (currently ${v.length}).`;
  switch (f.type) {
    case "url":
      return LINK_RE.test(v) ? null : `${f.label} must start with /, #, https://, mailto: or tel:.`;
    case "image":
    case "video":
      return ASSET_RE.test(v) ? null : `${f.label} must be a site path (/img/…) or a full https:// URL.`;
    case "email":
      return EMAIL_RE.test(v) ? null : `${f.label} must be a valid email address.`;
    case "color":
      return COLOR_RE.test(v) ? null : `${f.label} must be a hex colour such as #0504AA.`;
    case "slug":
      return SLUG_RE.test(v) ? null : `${f.label} may only contain lowercase letters, numbers and single hyphens.`;
    case "tel":
      return TEL_RE.test(v) ? null : `${f.label} may only contain digits, spaces, +, ( ) and -.`;
    default:
      return null;
  }
}

function coerceField(f: Field, raw: unknown, path: string, errors: FieldErrors): unknown {
  switch (f.type) {
    case "number": {
      const n = typeof raw === "number" ? raw : Number(toStr(raw).trim());
      if (raw === "" || raw === undefined || raw === null || Number.isNaN(n)) {
        if (f.required) errors[path] = `${f.label} is required.`;
        return f.min ?? 0;
      }
      if (f.min !== undefined && n < f.min) errors[path] = `${f.label} must be at least ${f.min}.`;
      if (f.max !== undefined && n > f.max) errors[path] = `${f.label} must be at most ${f.max}.`;
      return n;
    }
    case "boolean":
      return raw === true || raw === "true" || raw === 1 || raw === "1";
    case "select": {
      const v = toStr(raw);
      if (f.options.some((o) => o.value === v)) return v;
      if (v || f.required) errors[path] = `Choose a valid option for ${f.label}.`;
      return f.options[0]?.value ?? "";
    }
    case "list": {
      const arr = Array.isArray(raw) ? raw : [];
      const out = arr.map((x) => toStr(x).trim()).filter(Boolean);
      if (f.required && out.length === 0) errors[path] = `Add at least one ${f.itemLabel ?? "item"}.`;
      if (f.maxItems && out.length > f.maxItems) errors[path] = `${f.label} can have at most ${f.maxItems} items.`;
      out.forEach((s, i) => {
        if (s.length > 5000) errors[`${path}.${i}`] = `Item ${i + 1} is too long (max 5000 characters).`;
      });
      return out;
    }
    case "group":
      return coerceInto(f.fields, isObj(raw) ? raw : {}, path, errors);
    case "repeater": {
      const arr = Array.isArray(raw) ? raw : [];
      if (f.required && arr.length === 0) errors[path] = `Add at least one ${f.itemLabel}.`;
      if (f.maxItems && arr.length > f.maxItems) errors[path] = `${f.label} can have at most ${f.maxItems} items.`;
      return arr.map((item, i) => coerceInto(f.fields, isObj(item) ? item : {}, `${path}.${i}`, errors));
    }
    default: {
      const v = toStr(raw).trim();
      const msg = checkText(f, v);
      if (msg) errors[path] = msg;
      return v;
    }
  }
}

function coerceInto(fields: Field[], input: Record<string, unknown>, prefix: string, errors: FieldErrors) {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    out[f.key] = coerceField(f, input[f.key], prefix ? `${prefix}.${f.key}` : f.key, errors);
  }
  return out;
}

/** Validates and normalises admin input. Unknown keys are dropped. */
export function coerce<T>(fields: Field[], input: unknown): { value: T; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const value = coerceInto(fields, isObj(input) ? input : {}, "", errors) as T;
  return { value, errors };
}

/**
 * Reads stored JSON: every field present in `stored` is normalised, every
 * missing field takes the default. Never throws.
 */
export function fill<T>(fields: Field[], stored: unknown, defaults: T): T {
  if (!isObj(stored)) return defaults;
  const def = defaults as unknown as Record<string, unknown>;
  const out: Record<string, unknown> = { ...def };
  const scratch: FieldErrors = {};
  for (const f of fields) {
    if (!(f.key in stored)) continue;
    if (f.type === "group") {
      out[f.key] = fill(f.fields, stored[f.key], def[f.key] ?? emptyValue(f));
    } else {
      out[f.key] = coerceField(f, stored[f.key], f.key, scratch);
    }
  }
  return out as T;
}

/** Blank value for a field (used for "add item" and missing defaults). */
export function emptyValue(f: Field): unknown {
  switch (f.type) {
    case "number":
      return f.min ?? 0;
    case "boolean":
      return false;
    case "select":
      return f.options[0]?.value ?? "";
    case "list":
    case "repeater":
      return [];
    case "group":
      return emptyObject(f.fields);
    default:
      return "";
  }
}

export function emptyObject(fields: Field[]): Record<string, unknown> {
  return Object.fromEntries(fields.map((f) => [f.key, emptyValue(f)]));
}

/* ---------- small builders so definitions stay readable ---------- */

type Opt<F> = Omit<F, "key" | "label" | "type">;

export const text = (key: string, label: string, o: Opt<TextField> = {}): TextField => ({ key, label, type: "text", ...o });
export const textarea = (key: string, label: string, o: Opt<TextField> = {}): TextField => ({ key, label, type: "textarea", ...o });
export const url = (key: string, label: string, o: Opt<TextField> = {}): TextField => ({ key, label, type: "url", ...o });
export const email = (key: string, label: string, o: Opt<TextField> = {}): TextField => ({ key, label, type: "email", ...o });
export const tel = (key: string, label: string, o: Opt<TextField> = {}): TextField => ({ key, label, type: "tel", ...o });
export const color = (key: string, label: string, o: Opt<TextField> = {}): TextField => ({ key, label, type: "color", ...o });
export const image = (key: string, label: string, o: Opt<TextField> = {}): TextField => ({ key, label, type: "image", ...o });
export const video = (key: string, label: string, o: Opt<TextField> = {}): TextField => ({ key, label, type: "video", ...o });
export const slug = (key: string, label: string, o: Opt<TextField> = {}): TextField => ({ key, label, type: "slug", ...o });
export const number = (key: string, label: string, o: Opt<NumberField> = {}): NumberField => ({ key, label, type: "number", ...o });
export const boolean = (key: string, label: string, o: Opt<BooleanField> = {}): BooleanField => ({ key, label, type: "boolean", ...o });
export const select = (key: string, label: string, options: SelectField["options"], o: Omit<Opt<SelectField>, "options"> = {}): SelectField => ({
  key,
  label,
  type: "select",
  options,
  ...o,
});
export const list = (key: string, label: string, o: Opt<ListField> = {}): ListField => ({ key, label, type: "list", ...o });
export const group = (key: string, label: string, fields: Field[], o: Omit<Opt<GroupField>, "fields"> = {}): GroupField => ({
  key,
  label,
  type: "group",
  fields,
  ...o,
});
export const repeater = (
  key: string,
  label: string,
  itemLabel: string,
  fields: Field[],
  o: Omit<Opt<RepeaterField>, "fields" | "itemLabel"> = {}
): RepeaterField => ({ key, label, type: "repeater", itemLabel, fields, ...o });

/** A { label, href } link pair. */
export const link = (key: string, label: string, o: { required?: boolean; help?: string } = {}): GroupField =>
  group(key, label, [text("label", "Button text", { required: o.required, max: 60 }), url("href", "Link", { required: o.required })], { help: o.help });

const keywordsField = () =>
  textarea("keywords", "Meta keywords", {
    max: 500,
    rows: 2,
    help: "Comma-separated, e.g. fish feed, floating feed, aquaculture feed West Bengal. Leave empty to use the site-wide keywords.",
  });

/** Standard page SEO block: meta title, description and keywords. */
export const seo = (o: { required?: boolean; label?: string } = {}) =>
  group("seo", o.label ?? "Search engines (SEO)", [
    text("title", "Meta title", { required: o.required ?? true, max: 70, help: "Shown in the browser tab and Google results. Keep under ~60 characters." }),
    textarea("description", "Meta description", { max: 300, rows: 2, help: "One or two sentences shown under the title in Google results (about 150 characters)." }),
    keywordsField(),
  ]);
