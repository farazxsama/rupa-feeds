"use client";

import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from "react";
import { inputCls } from "@/components/admin/ui";

/** Labelled inputs for the dashboards, with inline error text. */

type Common = { label: ReactNode; error?: string; hint?: ReactNode; className?: string; optional?: boolean };

export const TextInput = forwardRef<
  HTMLInputElement,
  Common & Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "className"> & { onChange: (v: string) => void; prefix?: ReactNode }
>(function TextInput({ label, error, hint, className = "", onChange, optional, prefix, id, name, ...rest }, ref) {
  const fid = id ?? (name ? `f-${name}` : undefined);
  return (
    <label className={`block ${className}`} htmlFor={fid}>
      <span className="mb-1.5 flex items-baseline justify-between gap-2 text-[13px] font-semibold text-slate-700">
        {label}
        {optional && <span className="text-[11.5px] font-medium text-slate-400">Optional</span>}
      </span>
      <span className="relative block">
        {prefix && <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[14px] text-slate-400">{prefix}</span>}
        <input
          ref={ref}
          id={fid}
          name={name}
          {...rest}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? true : undefined}
          className={`${inputCls(!!error)} ${prefix ? (typeof prefix === "string" && prefix.length > 1 ? "pl-12" : "pl-8") : ""}`}
        />
      </span>
      {error ? <span className="mt-1.5 block text-[12.5px] font-medium text-red-600">{error}</span> : hint ? <span className="mt-1.5 block text-[12px] text-slate-500">{hint}</span> : null}
    </label>
  );
});

export function SelectInput({
  label,
  error,
  hint,
  className = "",
  onChange,
  optional,
  children,
  id,
  name,
  ...rest
}: Common & Omit<SelectHTMLAttributes<HTMLSelectElement>, "onChange" | "className"> & { onChange: (v: string) => void }) {
  const fid = id ?? (name ? `f-${name}` : undefined);
  return (
    <label className={`block ${className}`} htmlFor={fid}>
      <span className="mb-1.5 flex items-baseline justify-between gap-2 text-[13px] font-semibold text-slate-700">
        {label}
        {optional && <span className="text-[11.5px] font-medium text-slate-400">Optional</span>}
      </span>
      <select id={fid} name={name} {...rest} onChange={(e) => onChange(e.target.value)} aria-invalid={error ? true : undefined} className={inputCls(!!error)}>
        {children}
      </select>
      {error ? <span className="mt-1.5 block text-[12.5px] font-medium text-red-600">{error}</span> : hint ? <span className="mt-1.5 block text-[12px] text-slate-500">{hint}</span> : null}
    </label>
  );
}
