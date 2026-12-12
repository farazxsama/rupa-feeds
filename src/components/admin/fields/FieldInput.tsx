"use client";

import { useId, useState } from "react";
import { ChevronDown, ChevronUp, Copy, Plus, Trash2 } from "lucide-react";
import { emptyObject, type Field, type FieldErrors, type ListField, type RepeaterField } from "@/content/fields";
import { InfoTip, inputCls } from "../ui";
import { Dropdown } from "@/components/dashboard/Dropdown";
import { AssetField } from "./AssetField";

/**
 * Renders any field from the content registry. Values flow down, changes flow
 * up via `onChange`; `errors` is keyed by dotted path (e.g. "items.2.title").
 */
type Props = {
  field: Field;
  value: unknown;
  onChange: (v: unknown) => void;
  path: string;
  errors: FieldErrors;
};

const isWide = (f: Field) => f.wide || ["textarea", "list", "group", "repeater"].includes(f.type) || f.type === "image" || f.type === "video";

export function FieldGrid({ fields, value, onChange, path, errors }: { fields: Field[]; value: Record<string, unknown>; onChange: (v: Record<string, unknown>) => void; path: string; errors: FieldErrors }) {
  return (
    <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
      {fields.map((f) => (
        <div key={f.key} className={isWide(f) ? "md:col-span-2" : undefined}>
          <FieldInput
            field={f}
            value={value?.[f.key]}
            onChange={(v) => onChange({ ...value, [f.key]: v })}
            path={path ? `${path}.${f.key}` : f.key}
            errors={errors}
          />
        </div>
      ))}
    </div>
  );
}

/** Field label; the field's help text sits behind an "i" icon next to it. */
function Label({ htmlFor, field }: { htmlFor?: string; field: Field }) {
  return (
    <span className="mb-1.5 flex items-center gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-slate-800">
        {field.label}
        {field.required && (
          <span className="ml-0.5 text-red-600" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {field.help && (
        <InfoTip label={`About ${field.label}`} size={14}>
          {field.help}
        </InfoTip>
      )}
    </span>
  );
}

/** Error text, plus the help text for screen readers (sighted users get it from the info icon). */
function Help({ id, field, error }: { id: string; field: Field; error?: string }) {
  return (
    <>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[12.5px] font-medium text-red-600">
          {error}
        </p>
      )}
      {field.help && (
        <p id={`${id}-help`} className="sr-only">
          {field.help}
        </p>
      )}
    </>
  );
}

const describedBy = (id: string, field: Field, error?: string) => [error && `${id}-error`, field.help && `${id}-help`].filter(Boolean).join(" ") || undefined;

export function FieldInput({ field, value, onChange, path, errors }: Props) {
  const id = useId();
  const error = errors[path];
  const common = {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy(id, field, error),
    "data-field-path": path,
  };

  switch (field.type) {
    case "group":
      return (
        <fieldset className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5" data-field-path={path}>
          <legend className="flex items-center gap-1.5 px-1 text-[13.5px] font-semibold text-slate-900">
            {field.label}
            {field.help && (
              <InfoTip label={`About ${field.label}`} size={14}>
                {field.help}
              </InfoTip>
            )}
          </legend>
          {error && <p className="mb-3 text-sm font-medium text-red-600">{error}</p>}
          <FieldGrid fields={field.fields} value={(value as Record<string, unknown>) ?? {}} onChange={onChange} path={path} errors={errors} />
        </fieldset>
      );
    case "repeater":
      return <RepeaterInput field={field} value={Array.isArray(value) ? value : []} onChange={onChange} path={path} errors={errors} />;
    case "list":
      return <ListInput field={field} value={Array.isArray(value) ? (value as string[]) : []} onChange={onChange} path={path} errors={errors} />;
    case "boolean":
      return (
        <div>
          <span className="inline-flex items-center gap-2">
            <label htmlFor={id} className="inline-flex cursor-pointer items-center gap-3">
              <input {...common} type="checkbox" role="switch" checked={value === true} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
              <span
                aria-hidden="true"
                className="relative h-6 w-11 flex-none rounded-full bg-slate-200 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-all peer-checked:bg-emerald-500 peer-checked:after:left-[22px] peer-focus-visible:ring-4 peer-focus-visible:ring-emerald-500/20"
              />
              <span className="text-[13.5px] font-semibold text-slate-800">{field.label}</span>
            </label>
            {field.help && (
              <InfoTip label={`About ${field.label}`} size={14}>
                {field.help}
              </InfoTip>
            )}
          </span>
          <Help id={id} field={field} error={error} />
        </div>
      );
    case "select":
      return (
        <div>
          <Label htmlFor={id} field={field} />
          <Dropdown
            id={id}
            ariaLabel={field.label}
            value={String(value ?? "")}
            onChange={onChange}
            error={error ? " " : undefined}
            options={field.options.map((o) => ({ value: String(o.value), label: o.label }))}
          />
          <Help id={id} field={field} error={error} />
        </div>
      );
    case "number":
      return (
        <div>
          <Label htmlFor={id} field={field} />
          <input
            {...common}
            type="number"
            min={field.min}
            max={field.max}
            value={value === undefined || value === null ? "" : String(value)}
            onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
            className={inputCls(!!error)}
          />
          <Help id={id} field={field} error={error} />
        </div>
      );
    case "image":
    case "video":
      return (
        <div>
          <Label htmlFor={id} field={field} />
          <AssetField id={id} kind={field.type} value={String(value ?? "")} onChange={onChange} invalid={!!error} describedBy={common["aria-describedby"]} />
          <Help id={id} field={field} error={error} />
        </div>
      );
    case "textarea":
      return (
        <div>
          <Label htmlFor={id} field={field} />
          <textarea
            {...common}
            rows={field.rows ?? 4}
            value={String(value ?? "")}
            placeholder={field.placeholder}
            onChange={(e) => onChange(e.target.value)}
            className={`${inputCls(!!error)} resize-y leading-relaxed`}
          />
          <Counter value={String(value ?? "")} max={field.max ?? 5000} />
          <Help id={id} field={field} error={error} />
        </div>
      );
    case "color": {
      const v = String(value ?? "");
      return (
        <div>
          <Label htmlFor={id} field={field} />
          <div className="flex gap-2">
            <input
              type="color"
              aria-label={`${field.label} picker`}
              value={/^#[0-9a-f]{6}$/i.test(v) ? v : "#000000"}
              onChange={(e) => onChange(e.target.value.toUpperCase())}
              className="h-10 w-12 flex-none cursor-pointer rounded-lg border border-slate-300 bg-white p-1"
            />
            <input {...common} type="text" value={v} placeholder="#0504AA" onChange={(e) => onChange(e.target.value)} className={inputCls(!!error)} />
          </div>
          <Help id={id} field={field} error={error} />
        </div>
      );
    }
    default:
      return (
        <div>
          <Label htmlFor={id} field={field} />
          <input
            {...common}
            type={field.type === "email" ? "email" : field.type === "tel" ? "tel" : "text"}
            inputMode={field.type === "url" ? "url" : undefined}
            value={String(value ?? "")}
            placeholder={field.placeholder ?? (field.type === "url" ? "/page or https://…" : undefined)}
            onChange={(e) => onChange(field.type === "slug" ? e.target.value.toLowerCase().replace(/\s+/g, "-") : e.target.value)}
            className={inputCls(!!error)}
          />
          <Help id={id} field={field} error={error} />
        </div>
      );
  }
}

function Counter({ value, max }: { value: string; max: number }) {
  const n = value.length;
  if (n < max * 0.8) return null;
  return <p className={`mt-1 text-right text-xs ${n > max ? "font-semibold text-red-600" : "text-slate-500"}`}>{`${n} / ${max}`}</p>;
}

const iconBtn =
  "rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent";

function move<T>(arr: T[], from: number, to: number): T[] {
  const copy = arr.slice();
  const [x] = copy.splice(from, 1);
  copy.splice(to, 0, x);
  return copy;
}

function ListInput({ field, value, onChange, path, errors }: { field: ListField; value: string[]; onChange: (v: unknown) => void; path: string; errors: FieldErrors }) {
  const id = useId();
  const error = errors[path];
  const label = field.itemLabel ?? "item";
  const full = field.maxItems !== undefined && value.length >= field.maxItems;
  const set = (i: number, v: string) => onChange(value.map((x, j) => (j === i ? v : x)));
  return (
    <div data-field-path={path}>
      <Label field={field} />
      <ol className="space-y-2">
        {value.map((item, i) => (
          <li key={i} className="flex items-start gap-2">
            <span className="mt-2.5 w-6 flex-none text-right text-xs font-semibold text-slate-400">{i + 1}.</span>
            {field.multiline ? (
              <textarea
                rows={3}
                value={item}
                aria-label={`${field.label} ${i + 1}`}
                aria-invalid={errors[`${path}.${i}`] ? true : undefined}
                onChange={(e) => set(i, e.target.value)}
                className={`${inputCls(!!errors[`${path}.${i}`])} resize-y leading-relaxed`}
              />
            ) : (
              <input
                type="text"
                value={item}
                aria-label={`${field.label} ${i + 1}`}
                aria-invalid={errors[`${path}.${i}`] ? true : undefined}
                onChange={(e) => set(i, e.target.value)}
                className={inputCls(!!errors[`${path}.${i}`])}
              />
            )}
            <div className="flex flex-none items-center pt-0.5">
              <button type="button" className={iconBtn} disabled={i === 0} onClick={() => onChange(move(value, i, i - 1))} aria-label={`Move ${label} ${i + 1} up`}>
                <ChevronUp size={16} />
              </button>
              <button type="button" className={iconBtn} disabled={i === value.length - 1} onClick={() => onChange(move(value, i, i + 1))} aria-label={`Move ${label} ${i + 1} down`}>
                <ChevronDown size={16} />
              </button>
              <button type="button" className={`${iconBtn} hover:!bg-red-50 hover:!text-red-600`} onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Remove ${label} ${i + 1}`}>
                <Trash2 size={16} />
              </button>
            </div>
          </li>
        ))}
      </ol>
      {value.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 px-3 py-3 text-sm text-slate-500">No {label}s yet.</p>}
      <button
        type="button"
        disabled={full}
        onClick={() => onChange([...value, ""])}
        className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-dash-700 hover:bg-dash-100/60 disabled:cursor-not-allowed disabled:text-slate-400"
      >
        <Plus size={16} /> Add {label}
      </button>
      <Help id={id} field={field} error={error} />
    </div>
  );
}

function RepeaterInput({ field, value, onChange, path, errors }: { field: RepeaterField; value: unknown[]; onChange: (v: unknown) => void; path: string; errors: FieldErrors }) {
  const id = useId();
  const [open, setOpen] = useState<Set<number>>(() => new Set(value.length <= 3 ? value.map((_, i) => i) : []));
  const error = errors[path];
  const full = field.maxItems !== undefined && value.length >= field.maxItems;
  const hasError = (i: number) => Object.keys(errors).some((k) => k.startsWith(`${path}.${i}.`) || k === `${path}.${i}`);

  const toggle = (i: number) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  const reorder = (from: number, to: number) => {
    onChange(move(value, from, to));
    setOpen((s) => {
      const a = s.has(from);
      const b = s.has(to);
      const n = new Set(s);
      n.delete(from);
      n.delete(to);
      if (a) n.add(to);
      if (b) n.add(from);
      return n;
    });
  };
  const remove = (i: number) => {
    onChange(value.filter((_, j) => j !== i));
    setOpen((s) => new Set([...s].filter((x) => x !== i).map((x) => (x > i ? x - 1 : x))));
  };

  return (
    <div data-field-path={path}>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <Label field={field} />
        <span className="text-xs text-slate-500">
          {value.length} {value.length === 1 ? field.itemLabel : `${field.itemLabel}s`}
          {field.maxItems ? ` · max ${field.maxItems}` : ""}
        </span>
      </div>
      <ol className="space-y-2.5">
        {value.map((item, i) => {
          const rec = (item ?? {}) as Record<string, unknown>;
          const title = (field.titleKey && String(rec[field.titleKey] ?? "").trim()) || `${field.itemLabel[0].toUpperCase()}${field.itemLabel.slice(1)} ${i + 1}`;
          const isOpen = open.has(i) || hasError(i);
          return (
            <li key={i} className={`rounded-xl border bg-white ${hasError(i) ? "border-red-300" : "border-slate-200"}`}>
              <div className="flex items-center gap-1 py-1.5 pl-3 pr-1.5">
                <button type="button" onClick={() => toggle(i)} aria-expanded={isOpen} className="flex min-w-0 flex-1 items-center gap-2 py-1 text-left">
                  <ChevronDown size={16} className={`flex-none text-slate-400 transition-transform ${isOpen ? "" : "-rotate-90"}`} aria-hidden="true" />
                  <span className="truncate text-sm font-semibold text-slate-800">{title}</span>
                  {hasError(i) && <span className="flex-none text-xs font-semibold text-red-600">· needs attention</span>}
                </button>
                <button type="button" className={iconBtn} disabled={i === 0} onClick={() => reorder(i, i - 1)} aria-label={`Move ${title} up`}>
                  <ChevronUp size={16} />
                </button>
                <button type="button" className={iconBtn} disabled={i === value.length - 1} onClick={() => reorder(i, i + 1)} aria-label={`Move ${title} down`}>
                  <ChevronDown size={16} />
                </button>
                <button
                  type="button"
                  className={iconBtn}
                  disabled={full}
                  onClick={() => {
                    const copy = value.slice();
                    copy.splice(i + 1, 0, structuredClone(item));
                    onChange(copy);
                  }}
                  aria-label={`Duplicate ${title}`}
                >
                  <Copy size={15} />
                </button>
                <button type="button" className={`${iconBtn} hover:!bg-red-50 hover:!text-red-600`} onClick={() => remove(i)} aria-label={`Remove ${title}`}>
                  <Trash2 size={16} />
                </button>
              </div>
              {isOpen && (
                <div className="border-t border-slate-100 p-4">
                  <FieldGrid fields={field.fields} value={rec} onChange={(v) => onChange(value.map((x, j) => (j === i ? v : x)))} path={`${path}.${i}`} errors={errors} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {value.length === 0 && <p className="rounded-xl border border-dashed border-slate-300 px-4 py-4 text-sm text-slate-500">No {field.itemLabel}s yet.</p>}
      <button
        type="button"
        disabled={full}
        onClick={() => {
          onChange([...value, emptyObject(field.fields)]);
          setOpen((s) => new Set(s).add(value.length));
        }}
        className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-semibold text-dash-700 hover:bg-dash-100/60 disabled:cursor-not-allowed disabled:text-slate-400"
      >
        <Plus size={16} /> Add {field.itemLabel}
      </button>
      <Help id={id} field={field} error={error} />
    </div>
  );
}
