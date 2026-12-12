/**
 * Billing types and helpers shared by the server (validation, SQL) and the
 * counter UI. No server-only imports here.
 */

export const PAYMENT_MODES = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "card", label: "Card" },
  { value: "bank", label: "Bank transfer" },
  { value: "credit", label: "Credit (pay later)" },
] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number]["value"];
export const isPaymentMode = (v: unknown): v is PaymentMode => PAYMENT_MODES.some((m) => m.value === v);
export const paymentLabel = (v: string) => PAYMENT_MODES.find((m) => m.value === v)?.label ?? v;

export const MAX_ITEMS = 30;

export type BillingBranch = { id: number; name: string; address: string; phone: string; isActive: boolean };

export type Customer = { id: number; name: string; phone: string; village: string; notes: string; createdAt: string };

export type CustomerSummary = Customer & {
  bills: number;
  bags: number;
  spent: number;
  due: number;
  lastPurchase: string | null;
};

export type SaleItem = { productName: string; bagSizeKg: number | null; bags: number; rate: number; amount: number };

export type Sale = {
  id: number;
  billNo: string;
  branchId: number;
  branchName: string;
  customerId: number;
  customerName: string;
  customerPhone: string;
  customerVillage: string;
  saleDate: string; // YYYY-MM-DD
  totalBags: number;
  subtotal: number;
  discount: number;
  total: number;
  amountPaid: number;
  due: number;
  paymentMode: string;
  paymentRef: string;
  vehicleNo: string;
  notes: string;
  createdByName: string;
  updatedByName: string;
  createdAt: string;
  updatedAt: string;
  items: SaleItem[];
};

/** A bill in lists: items summarised to one line. */
export type SaleRow = Omit<Sale, "items"> & { itemsSummary: string };

export type SaleTotals = { bills: number; bags: number; amount: number; paid: number; due: number };

export type SalesPage = { rows: SaleRow[]; total: number; page: number; pageSize: number; totals: SaleTotals };

export type SaleInput = {
  branchId?: number | null;
  customer: { name: string; phone: string; village?: string };
  saleDate: string;
  items: { productName: string; bagSizeKg?: number | string | null; bags: number | string; rate: number | string }[];
  discount?: number | string;
  amountPaid?: number | string | null;
  paymentMode: string;
  paymentRef?: string;
  vehicleNo?: string;
  notes?: string;
};

export type BillingMeta = {
  user: { id: number; name: string; username: string; role: "super_admin" | "staff"; branchId: number | null; branchName: string | null };
  branches: BillingBranch[];
  products: string[];
  today: string;
};

export type BillingStats = {
  today: SaleTotals;
  month: SaleTotals;
  byBranch: (SaleTotals & { branchId: number; branchName: string })[];
  topProducts: { productName: string; bags: number; amount: number }[];
  daily: { date: string; amount: number; bags: number }[];
  recent: SaleRow[];
  dueCustomers: { id: number; name: string; phone: string; due: number }[];
};

/** Keeps the digits; drops a leading 91 / 0 on Indian mobile numbers. */
export function normalizePhone(raw: string): string {
  let d = raw.replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("91")) d = d.slice(2);
  else if (d.length === 11 && d.startsWith("0")) d = d.slice(1);
  return d;
}

export const isValidPhone = (digits: string) => /^\d{10}$/.test(digits);

export const formatPhone = (digits: string) => (digits.length === 10 ? `${digits.slice(0, 5)} ${digits.slice(5)}` : digits);

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 });
export const formatMoney = (n: number) => inr.format(Number.isFinite(n) ? n : 0);

const num = new Intl.NumberFormat("en-IN");
export const formatNumber = (n: number) => num.format(Number.isFinite(n) ? n : 0);

/** "2026-12-12" → "12 Dec 2026" (no timezone shifts). */
export function formatDay(ymd: string | null | undefined) {
  if (!ymd || !/^\d{4}-\d{2}-\d{2}/.test(ymd)) return "—";
  const [y, m, d] = ymd.slice(0, 10).split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

/** Money as integer paise, so totals never drift. */
export const toPaise = (v: unknown): number | null => {
  if (v === "" || v === null || v === undefined) return null;
  const n = typeof v === "number" ? v : Number(String(v).replace(/,/g, "").trim());
  if (!Number.isFinite(n)) return null;
  return Math.round(n * 100);
};

/** Line and bill totals as the counter screen shows them (the server recomputes the same way). */
export function computeTotals(items: { bags: unknown; rate: unknown }[], discount: unknown) {
  let bags = 0;
  let subtotal = 0;
  for (const it of items) {
    const b = Number(it.bags);
    const r = toPaise(it.rate) ?? 0;
    if (Number.isInteger(b) && b > 0) {
      bags += b;
      subtotal += b * r;
    }
  }
  const disc = Math.min(Math.max(toPaise(discount) ?? 0, 0), subtotal);
  return { bags, subtotal: subtotal / 100, discount: disc / 100, total: (subtotal - disc) / 100 };
}
