"use client";

import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { AlertTriangle, Info, Loader2, X, XCircle } from "lucide-react";

/* Small set of admin building blocks — kept in one file so every screen looks the same. */

type Variant = "primary" | "secondary" | "danger" | "ghost";
const VARIANT: Record<Variant, string> = {
  primary:
    "bg-dash-700 text-white shadow-[0_1px_2px_rgb(var(--dash-700)/0.3),inset_0_1px_0_rgba(255,255,255,0.14)] hover:bg-dash-800 focus-visible:ring-dash-500/40 disabled:bg-dash-700/45 disabled:shadow-none",
  secondary:
    "bg-white text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.05)] ring-1 ring-inset ring-slate-200 hover:bg-slate-50 hover:ring-slate-300 focus-visible:ring-dash-500/40 disabled:text-slate-400",
  danger: "bg-red-600 text-white shadow-[0_1px_2px_rgba(220,38,38,0.3)] hover:bg-red-700 focus-visible:ring-red-500/40 disabled:bg-red-600/45",
  ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus-visible:ring-dash-500/40 disabled:text-slate-300",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  children,
  className = "",
  disabled,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: "sm" | "md"; loading?: boolean; icon?: ReactNode }) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 whitespace-nowrap font-semibold transition-all active:scale-[0.98] focus-visible:outline-none focus-visible:ring-4 disabled:cursor-not-allowed disabled:active:scale-100 ${
        size === "sm" ? "rounded-lg px-2.5 py-1.5 text-xs" : "rounded-xl px-4 py-2.5 text-[13.5px]"
      } ${VARIANT[variant]} ${className}`}
    >
      {loading ? <Loader2 size={size === "sm" ? 14 : 16} className="animate-spin" aria-hidden="true" /> : icon}
      {children}
    </button>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] ring-1 ring-slate-200/70 ${className}`}>
      {children}
    </div>
  );
}

export function PageHeader({ title, description, actions, eyebrow, info }: { title: string; description?: string; actions?: ReactNode; eyebrow?: string; info?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-dash-kicker">{eyebrow}</p>}
        <h1 className="flex items-center gap-2 text-[26px] font-bold leading-tight tracking-[-0.025em] text-slate-900">
          {title}
          {info && <InfoTip label={`About ${title}`}>{info}</InfoTip>}
        </h1>
        {description && <p className="mt-1.5 max-w-2xl text-[14px] leading-relaxed text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

const NOTICE = {
  error: { cls: "border-red-200 bg-red-50 text-red-800", Icon: XCircle },
  warning: { cls: "border-amber-200 bg-amber-50 text-amber-900", Icon: AlertTriangle },
  info: { cls: "border-dash-100 bg-dash-100/50 text-dash-900", Icon: Info },
};

export function Notice({ tone = "info", title, children, action }: { tone?: keyof typeof NOTICE; title: string; children?: ReactNode; action?: ReactNode }) {
  const { cls, Icon } = NOTICE[tone];
  return (
    <div role={tone === "error" ? "alert" : undefined} className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-start ${cls}`}>
      <Icon size={18} className="mt-0.5 flex-none" aria-hidden="true" />
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">{title}</p>
        {children && <div className="mt-1 opacity-90">{children}</div>}
      </div>
      {action}
    </div>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-slate-200/70 ${className}`} />;
}

export function FormSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading" className="space-y-6">
      <Skeleton className="h-8 w-64" />
      <Card className="space-y-5 p-6">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className={i % 3 === 2 ? "h-24 w-full" : "h-10 w-full"} />
          </div>
        ))}
      </Card>
    </div>
  );
}

export type BadgeTone = "slate" | "green" | "amber" | "blue" | "red" | "violet" | "sky" | "rose" | "teal" | "orange";
/** Colourful status pill. */
export function Badge({ tone = "slate", children }: { tone?: BadgeTone; children: ReactNode }) {
  const cls = {
    slate: "bg-slate-100 text-slate-700 ring-slate-500/10",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
    blue: "bg-sky-50 text-sky-700 ring-sky-600/20",
    sky: "bg-sky-50 text-sky-700 ring-sky-600/20",
    red: "bg-red-50 text-red-700 ring-red-600/20",
    violet: "bg-violet-50 text-violet-700 ring-violet-600/20",
    rose: "bg-rose-50 text-rose-700 ring-rose-600/20",
    teal: "bg-teal-50 text-teal-700 ring-teal-600/20",
    orange: "bg-orange-50 text-orange-700 ring-orange-600/20",
  }[tone];
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${cls}`}>{children}</span>;
}

/**
 * Small "i" button that explains something on hover, focus or tap.
 * The text is also exposed to screen readers as the button's description.
 */
export function InfoTip({ children, label = "More information", align = "center", size = 15 }: { children: ReactNode; label?: string; align?: "center" | "left" | "right"; size?: number }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);
  const pos = align === "left" ? "left-0" : align === "right" ? "right-0" : "left-1/2 -translate-x-1/2";
  return (
    <span ref={ref} className="relative inline-flex align-middle" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <button
        type="button"
        aria-label={label}
        aria-describedby={id}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        className="inline-flex rounded-full text-slate-400 transition-colors hover:text-slate-700 focus-visible:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/40"
      >
        <Info size={size} strokeWidth={2} aria-hidden="true" />
      </button>
      <span
        role="tooltip"
        id={id}
        className={`pointer-events-none absolute bottom-full z-50 mb-2 w-max max-w-[min(280px,80vw)] rounded-lg bg-zinc-900 px-3 py-2 text-left text-[12.5px] font-normal normal-case leading-relaxed tracking-normal text-white shadow-[0_12px_28px_-8px_rgba(0,0,0,0.4)] transition-opacity duration-150 ${pos} ${
          open ? "opacity-100" : "invisible opacity-0"
        }`}
      >
        {children}
      </span>
    </span>
  );
}

export function EmptyState({ icon, title, children, action }: { icon?: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-14 text-center">
      {icon && <div className="mb-3 text-slate-400">{icon}</div>}
      <p className="font-semibold text-slate-800">{title}</p>
      {children && <div className="mt-1 max-w-md text-sm text-slate-600">{children}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Accessible modal built on <dialog>. */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: "md" | "lg" | "xl";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const width = { md: "max-w-lg", lg: "max-w-3xl", xl: "max-w-5xl" }[size];
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className={`w-[calc(100vw-2rem)] ${width} rounded-2xl p-0 font-ui shadow-[0_30px_80px_-20px_rgba(0,0,0,0.45)] backdrop:bg-zinc-950/40 backdrop:backdrop-blur-sm`}
    >
      {open && (
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4">
            <h2 className="text-[17px] font-semibold tracking-[-0.01em] text-slate-900">{title}</h2>
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900" aria-label="Close">
              <X size={18} />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
          {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel = "Delete",
  tone = "danger",
  busy,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  body: ReactNode;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={busy ? () => {} : onClose}
      title={title}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button variant={tone} onClick={onConfirm} loading={busy}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-sm text-slate-700">{body}</div>
    </Modal>
  );
}

export const inputCls = (invalid?: boolean) =>
  `block w-full rounded-xl border bg-white px-3.5 py-2.5 text-[14px] text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-shadow placeholder:text-slate-400 focus:outline-none focus:ring-4 disabled:bg-slate-50 disabled:text-slate-500 ${
    invalid ? "border-red-400 focus:border-red-500 focus:ring-red-500/15" : "border-slate-200 hover:border-slate-300 focus:border-dash-500 focus:ring-dash-500/10"
  }`;

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
