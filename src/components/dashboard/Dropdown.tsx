"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";

export type DropdownOption = { value: string; label: string; hint?: string; icon?: ReactNode };

/**
 * Custom select (APG "select-only combobox"): looks the same in every browser,
 * shows a check on the chosen option, optional icon + hint per option and an
 * optional inline label ("Branch · All branches"). Keyboard: ↑/↓, Home/End,
 * Enter/Space, Esc, Tab, and type-to-jump.
 */
export function Dropdown({
  value,
  onChange,
  options,
  label,
  inlineLabel,
  ariaLabel,
  placeholder = "Choose…",
  error,
  hint,
  optional,
  disabled,
  align = "left",
  className = "",
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  options: DropdownOption[];
  /** Label above the field. */
  label?: ReactNode;
  /** Small grey caption inside the button, before the value. */
  inlineLabel?: string;
  /** Accessible name when there is no visible label. */
  ariaLabel?: string;
  placeholder?: string;
  error?: string;
  hint?: ReactNode;
  optional?: boolean;
  disabled?: boolean;
  align?: "left" | "right";
  className?: string;
  id?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const fid = id ?? `dd-${uid}`;
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const typed = useRef({ s: "", t: 0 });
  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.querySelector<HTMLElement>(`[data-i="${hi}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, hi]);

  const openList = () => {
    setHi(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  };
  const choose = (i: number) => {
    const o = options[i];
    if (!o) return;
    onChange(o.value);
    setOpen(false);
    btn.current?.focus();
  };

  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (open) setHi((h) => Math.min(h + 1, options.length - 1));
        else openList();
        break;
      case "ArrowUp":
        e.preventDefault();
        if (open) setHi((h) => Math.max(h - 1, 0));
        else openList();
        break;
      case "Home":
        if (open) {
          e.preventDefault();
          setHi(0);
        }
        break;
      case "End":
        if (open) {
          e.preventDefault();
          setHi(options.length - 1);
        }
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        if (open) choose(hi);
        else openList();
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          e.stopPropagation();
          setOpen(false);
        }
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const now = Date.now();
          const t = typed.current;
          t.s = now - t.t > 700 ? e.key.toLowerCase() : t.s + e.key.toLowerCase();
          t.t = now;
          const i = options.findIndex((o) => o.label.toLowerCase().startsWith(t.s));
          if (i >= 0) {
            if (open) setHi(i);
            else onChange(options[i].value);
          }
        }
    }
  };

  return (
    <div className={`block ${className}`}>
      {label && (
        <span id={`${fid}-label`} className="mb-1.5 flex items-baseline justify-between gap-2 text-[13px] font-semibold text-slate-700">
          {label}
          {optional && <span className="text-[11.5px] font-medium text-slate-400">Optional</span>}
        </span>
      )}
      <div ref={wrap} className="relative">
        <button
          ref={btn}
          id={fid}
          type="button"
          role="combobox"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${fid}-list`}
          aria-activedescendant={open ? `${fid}-o${hi}` : undefined}
          aria-labelledby={label ? `${fid}-label ${fid}` : undefined}
          aria-label={label ? undefined : ariaLabel ?? inlineLabel}
          aria-invalid={error ? true : undefined}
          disabled={disabled}
          onClick={() => (open ? setOpen(false) : openList())}
          onKeyDown={onKey}
          className={`flex w-full items-center gap-2 rounded-xl border bg-white px-3.5 py-2.5 text-left text-[14px] shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-shadow focus:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
            error
              ? "border-red-400 focus-visible:ring-red-500/15"
              : open
                ? "border-dash-500 ring-4 ring-dash-500/10"
                : "border-slate-200 hover:border-slate-300 focus-visible:border-dash-500 focus-visible:ring-dash-500/10"
          }`}
        >
          {inlineLabel && <span className="flex-none text-[13px] font-medium text-slate-400">{inlineLabel}</span>}
          {selected?.icon && <span className="flex-none text-slate-500">{selected.icon}</span>}
          <span className={`min-w-0 flex-1 truncate ${selected ? "font-medium text-slate-900" : "text-slate-400"}`}>{selected?.label ?? placeholder}</span>
          <ChevronDown size={16} aria-hidden="true" className={`flex-none text-slate-400 transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
        </button>

        {open && (
          <ul
            ref={list}
            id={`${fid}-list`}
            role="listbox"
            aria-label={typeof label === "string" ? label : ariaLabel ?? inlineLabel}
            tabIndex={-1}
            className={`absolute top-full z-40 mt-1.5 max-h-72 w-max min-w-full max-w-[min(24rem,calc(100vw-2rem))] overflow-y-auto rounded-xl bg-white p-1 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.25)] ring-1 ring-slate-200 ${
              align === "right" ? "right-0" : "left-0"
            }`}
          >
            {options.map((o, i) => {
              const sel = o.value === value;
              return (
                <li
                  key={o.value || "__empty"}
                  id={`${fid}-o${i}`}
                  data-i={i}
                  role="option"
                  aria-selected={sel}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(i)}
                  onMouseEnter={() => setHi(i)}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] ${i === hi ? "bg-slate-100" : ""}`}
                >
                  {o.icon && <span className="flex-none text-slate-500">{o.icon}</span>}
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate ${sel ? "font-semibold text-slate-900" : "font-medium text-slate-700"}`}>{o.label}</span>
                    {o.hint && <span className="block truncate text-[12px] text-slate-500">{o.hint}</span>}
                  </span>
                  <Check size={15} aria-hidden="true" className={`flex-none ${sel ? "text-slate-900" : "invisible"}`} />
                </li>
              );
            })}
          </ul>
        )}
      </div>
      {error ? (
        <span className="mt-1.5 block text-[12.5px] font-medium text-red-600">{error}</span>
      ) : hint ? (
        <span className="mt-1.5 block text-[12px] text-slate-500">{hint}</span>
      ) : null}
    </div>
  );
}
