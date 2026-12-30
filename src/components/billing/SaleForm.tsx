"use client";

/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Check, CheckCircle2, ChevronDown, FileText, History, Package, Plus, Printer, ReceiptText, Repeat2, Trash2, UserCheck, UserPlus, UserRound, X } from "lucide-react";
import { AdminApiError, api, errorMessage } from "@/components/admin/api";
import { useToast } from "@/components/admin/Toast";
import { Badge, Button, Card, InfoTip, Modal, Notice, PageHeader } from "@/components/admin/ui";
import { TextInput } from "@/components/dashboard/inputs";
import { Dropdown } from "@/components/dashboard/Dropdown";
import { PAYMENT_ICONS, PhotoUpload } from "./controls";
import { invalidateBillingMeta, useBillingMeta } from "./useBillingMeta";
import {
  BRANDS,
  COUNTER_MODES,
  INTEREST_METHODS,
  MAX_INTEREST,
  MAX_ITEMS,
  PAYMENT_MODES,
  brandPrefix,
  computeTotals,
  formatDay,
  formatMoney,
  formatNumber,
  formatPhone,
  interestMethodShort,
  isInterestMethod,
  normalizePhone,
  toPaise,
  type BrandKey,
  type CustomerSummary,
  type FeedProduct,
  type Sale,
} from "@/lib/billing/shared";

type Row = { key: number; productId: number | null; productName: string; bagSizeKg: string; bags: string; rate: string };
type CustomerState = { id: number | null; name: string; phone: string; village: string; photo: string; hadPhone: boolean };
type Profile = { customer: CustomerSummary; sales: Sale[] };

let keySeq = 1;
const blankRow = (): Row => ({ key: keySeq++, productId: null, productName: "", bagSizeKg: "", bags: "", rate: "" });
const EMPTY_CUSTOMER: CustomerState = { id: null, name: "", phone: "", village: "", photo: "", hadPhone: false };

/**
 * The counter screen. New bill by default; `editId` edits an existing bill;
 * `customerId` preselects a customer; `repeatSaleId` copies an old bill's lines.
 */
export default function SaleForm({ editId, customerId, repeatSaleId }: { editId?: number; customerId?: number; repeatSaleId?: number }) {
  const router = useRouter();
  const toast = useToast();
  const { meta, error: metaError, reload } = useBillingMeta();
  const isSuper = meta?.user.role === "super_admin";

  const [loading, setLoading] = useState(!!(editId || customerId || repeatSaleId));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [original, setOriginal] = useState<Sale | null>(null);

  const [branchId, setBranchId] = useState("");
  const [brand, setBrand] = useState<BrandKey>("rupa");
  const [billNo, setBillNo] = useState("");
  const [customer, setCustomer] = useState<CustomerState>(EMPTY_CUSTOMER);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [rows, setRows] = useState<Row[]>([blankRow()]);
  const [discount, setDiscount] = useState("");
  const [mode, setMode] = useState<string>("cash");
  const [paid, setPaid] = useState("");
  const [paidTouched, setPaidTouched] = useState(false);
  const [interest, setInterest] = useState("");
  const [interestMethod, setInterestMethod] = useState("");
  const [paymentRef, setPaymentRef] = useState("");
  const [vehicleNo, setVehicleNo] = useState("");
  const [notes, setNotes] = useState("");
  const [saleDate, setSaleDate] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Sale | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  /* ---------- defaults once meta arrives ---------- */
  useEffect(() => {
    if (!meta) return;
    setSaleDate((d) => d || meta.today);
    setBranchId((b) => b || (meta.user.branchId ? String(meta.user.branchId) : meta.branches.length === 1 ? String(meta.branches[0].id) : ""));
  }, [meta]);

  /* ---------- customer profile (history) ---------- */
  const loadProfile = useCallback(
    async (id: number) => {
      try {
        const p = await api<Profile>(`/api/billing/customers/${id}`);
        setProfile(p);
        return p;
      } catch (e) {
        toast.error("Couldn't load purchase history", errorMessage(e));
        return null;
      }
    },
    [toast]
  );

  const pickCustomer = useCallback(
    (c: { id: number; name: string; phone: string; village: string; photo: string }) => {
      setCustomer({ id: c.id, name: c.name, phone: c.phone, village: c.village, photo: c.photo, hadPhone: !!c.phone });
      setErrors((e) => ({ ...e, "customer.name": "", "customer.phone": "" }));
      void loadProfile(c.id);
    },
    [loadProfile]
  );

  const fillFromSale = (s: Sale, withPayment: boolean) => {
    setRows(
      s.items.map((i) => ({ key: keySeq++, productId: i.productId, productName: i.productName, bagSizeKg: i.bagSizeKg === null ? "" : String(i.bagSizeKg), bags: String(i.bags), rate: String(i.rate) }))
    );
    setBrand(s.brand);
    if (withPayment) {
      setBillNo(s.billNo);
      setDiscount(s.discount ? String(s.discount) : "");
      setMode(s.paymentMode);
      setPaid(String(s.initialPaid));
      setPaidTouched(true);
      setInterest(s.interestRate ? String(s.interestRate) : "");
      setInterestMethod(s.interestMethod);
      setPaymentRef(s.paymentRef);
      setVehicleNo(s.vehicleNo);
      setNotes(s.notes);
      setSaleDate(s.saleDate);
      setBranchId(String(s.branchId));
    }
  };

  const customerFromSale = (s: Sale): CustomerState => ({ id: s.customerId, name: s.customerName, phone: s.customerPhone, village: s.customerVillage, photo: s.customerPhoto, hadPhone: !!s.customerPhone });

  /* ---------- initial load for edit / repeat / preselected customer ---------- */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        if (editId) {
          const s = await api<Sale>(`/api/billing/sales/${editId}`);
          if (!alive) return;
          if (s.paymentMode !== "credit") {
            setLoadError("Only credit bills can be edited. Paid bills are final — ask the super admin to delete and re-create it if it's wrong.");
            return;
          }
          setOriginal(s);
          setCustomer(customerFromSale(s));
          fillFromSale(s, true);
          void loadProfile(s.customerId);
        } else if (repeatSaleId) {
          const s = await api<Sale>(`/api/billing/sales/${repeatSaleId}`);
          if (!alive) return;
          setCustomer(customerFromSale(s));
          fillFromSale(s, false);
          void loadProfile(s.customerId);
        } else if (customerId) {
          const p = await loadProfile(customerId);
          if (alive && p) setCustomer({ id: p.customer.id, name: p.customer.name, phone: p.customer.phone, village: p.customer.village, photo: p.customer.photo, hadPhone: !!p.customer.phone });
        }
      } catch (e) {
        if (alive) setLoadError(errorMessage(e));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId, repeatSaleId, customerId]);

  /* ---------- totals ---------- */
  const totals = useMemo(() => computeTotals(rows, discount), [rows, discount]);
  const paidValue = paidTouched ? (toPaise(paid) ?? 0) / 100 : mode === "credit" ? 0 : totals.total;
  const due = Math.max(0, Math.round((totals.total - paidValue) * 100) / 100);

  /* ---------- rows ---------- */
  const setRow = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const addRow = () => setRows((rs) => (rs.length >= MAX_ITEMS ? rs : [...rs, blankRow()]));
  const removeRow = (key: number) => setRows((rs) => (rs.length === 1 ? [blankRow()] : rs.filter((r) => r.key !== key)));

  /** Remembered rate: what this customer last paid for the same feed. */
  const lastRate = (productName: string) => {
    const name = productName.trim().toLowerCase();
    for (const s of profile?.sales ?? []) {
      const it = s.items.find((i) => i.productName.toLowerCase() === name);
      if (it) return String(it.rate);
    }
    return "";
  };

  const catalogue = meta?.catalogue ?? [];
  const branchNum = Number(branchId) || 0;
  /** Bags of a feed type available for this bill (stock + what this bill already took, when editing). */
  const available = (productId: number) => {
    const p = catalogue.find((c) => c.id === productId);
    if (!p || !branchNum) return null;
    let n = p.stock[branchNum] ?? 0;
    if (original && original.branchId === branchNum) n += original.items.filter((i) => i.productId === productId).reduce((a, i) => a + i.bags, 0);
    // other lines of this bill with the same feed
    return n;
  };

  const pickProduct = (key: number, p: FeedProduct) =>
    setRows((rs) =>
      rs.map((x) =>
        x.key === key
          ? {
              ...x,
              productId: p.id,
              productName: p.name,
              bagSizeKg: x.bagSizeKg || (p.bagSizeKg ? String(p.bagSizeKg) : ""),
              rate: x.rate || lastRate(p.name) || (p.rate ? String(p.rate) : ""),
            }
          : x
      )
    );

  /* ---------- save ---------- */
  const reset = () => {
    setCustomer(EMPTY_CUSTOMER);
    setProfile(null);
    setRows([blankRow()]);
    setBillNo("");
    setDiscount("");
    setMode("cash");
    setPaid("");
    setPaidTouched(false);
    setInterest("");
    setInterestMethod("");
    setPaymentRef("");
    setVehicleNo("");
    setNotes("");
    setSaleDate(meta?.today ?? "");
    setErrors({});
    setFormError(null);
    setSaved(null);
    setTimeout(() => nameRef.current?.focus(), 50);
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    if (saving) return;
    const usedRows = rows.filter((r) => r.productName.trim() || r.bags || r.rate);
    const body = {
      branchId: branchId ? Number(branchId) : null,
      brand,
      billNo: billNo.trim(),
      customerId: customer.id,
      customer: { name: customer.name, phone: customer.phone, village: customer.village, photo: customer.photo },
      saleDate,
      items: usedRows.map((r) => ({ productId: r.productId, productName: r.productName, bagSizeKg: r.bagSizeKg || null, bags: r.bags, rate: r.rate })),
      discount: discount || 0,
      amountPaid: paidTouched ? paid || 0 : null,
      interestRate: mode === "credit" ? interest || 0 : 0,
      interestMethod: mode === "credit" ? method : undefined,
      paymentMode: mode,
      paymentRef,
      vehicleNo,
      notes,
    };
    // keep field paths aligned with what the server reports (items.N refer to used rows)
    if (usedRows.length !== rows.length) setRows(usedRows.length ? usedRows : [blankRow()]);
    setSaving(true);
    setErrors({});
    setFormError(null);
    try {
      const sale = editId ? await api<Sale>(`/api/billing/sales/${editId}`, { method: "PUT", body }) : await api<Sale>("/api/billing/sales", { method: "POST", body });
      // stock and feed names changed
      invalidateBillingMeta();
      reload();
      if (editId) {
        toast.success("Bill updated", sale.billNo);
        router.push(`/billing/sales/${sale.id}`);
      } else {
        setSaved(sale);
      }
    } catch (err) {
      if (err instanceof AdminApiError && Object.keys(err.fields).length) {
        setErrors(err.fields);
        setFormError(err.message);
      } else {
        setFormError(errorMessage(err));
      }
    } finally {
      setSaving(false);
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLFormElement>) => {
    if ((e.ctrlKey || e.metaKey) && (e.key === "Enter" || e.key.toLowerCase() === "s")) {
      e.preventDefault();
      void submit();
    }
  };

  /* ---------- render ---------- */
  if (metaError) {
    return (
      <Notice tone="error" title="The billing counter couldn't load" action={<Button variant="secondary" onClick={reload}>Try again</Button>}>
        {metaError}
      </Notice>
    );
  }
  if (loadError) {
    return (
      <Notice tone="error" title="Couldn't open this bill" action={<Link href="/billing/sales" className="text-sm font-semibold underline">Back to bills</Link>}>
        {loadError}
      </Notice>
    );
  }
  if (meta && meta.branches.length === 0) {
    return (
      <Notice tone="warning" title="No branches yet">
        {isSuper ? "Add your branches under Website admin → Lists → Branches (or import the built-in ones), then come back here." : "Your branch isn't set up. Please ask the super admin."}
      </Notice>
    );
  }

  const branchName = meta?.branches.find((b) => String(b.id) === branchId)?.name;
  const err = (k: string) => errors[k] || undefined;
  // an existing credit bill stays credit (payments are taken on the bill)
  const modes = editId ? COUNTER_MODES.filter((m) => m.value === "credit") : mode === "card" ? [...COUNTER_MODES, PAYMENT_MODES.find((m) => m.value === "card")!] : COUNTER_MODES;
  const laterPaid = original ? original.credit.paymentsTotal : 0;
  const method = interestMethod || (isInterestMethod(meta?.settings.defaultInterestMethod) ? meta!.settings.defaultInterestMethod : "simple");

  return (
    <form onSubmit={submit} onKeyDown={onKeyDown} noValidate aria-busy={loading || !meta}>
      <PageHeader
        eyebrow={branchName ? `Billing · ${branchName}` : "Billing counter"}
        title={editId ? `Edit bill ${original?.billNo ?? ""}` : "New bill"}
        description={editId ? "Change anything and save. Stock, balance and interest are updated." : "Pick the brand, enter the customer, add the feed bags, take payment and save."}
        actions={
          editId ? (
            <Link href={`/billing/sales/${editId}`} className="text-[13.5px] font-semibold text-slate-600 hover:text-slate-900">
              Cancel
            </Link>
          ) : (
            <Button variant="secondary" onClick={reset} icon={<X size={15} aria-hidden="true" />}>
              Clear
            </Button>
          )
        }
      />

      {formError && (
        <div className="mb-5">
          <Notice tone="error" title={editId ? "The bill wasn't saved" : "The bill wasn't created"}>
            {formError}
          </Notice>
        </div>
      )}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px] 2xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="space-y-6">
          {/* ---------------- bill ---------------- */}
          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 text-[15px] font-semibold text-slate-900">
              <FileText size={16} className="text-dash-700" aria-hidden="true" /> Bill
            </h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <fieldset className="sm:col-span-2">
                <legend className="mb-1.5 text-[13px] font-semibold text-slate-700">Feed brand</legend>
                <div role="radiogroup" aria-label="Feed brand" className="grid grid-cols-2 gap-2">
                  {BRANDS.map((b) => {
                    const on = brand === b.value;
                    const logo = meta?.settings[b.value]?.logo;
                    return (
                      <button
                        key={b.value}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        onClick={() => setBrand(b.value)}
                        className={`flex items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[13.5px] font-semibold ring-1 ring-inset transition-all ${
                          on ? "bg-zinc-900 text-white ring-zinc-900" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300"
                        }`}
                      >
                        <span className={`flex h-8 w-10 flex-none items-center justify-center rounded-lg ${on ? "bg-white" : "bg-slate-50"}`}>
                          {logo ? <img src={logo} alt="" className="max-h-7 max-w-9 object-contain" /> : null}
                        </span>
                        <span className="min-w-0 flex-1 whitespace-nowrap">{b.label}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <TextInput
                label={
                  <span className="flex items-center gap-1.5">
                    Bill number
                    <InfoTip label="About bill numbers">Leave empty for the next automatic number ({brandPrefix(brand)}-series per branch and year). You can also change the number later on the bill page.</InfoTip>
                  </span>
                }
                optional
                name="billNo"
                placeholder={editId ? "" : branchId ? `Automatic (${brandPrefix(brand)}${branchId}-${(saleDate || "").slice(0, 4)}-…)` : "Automatic"}
                value={billNo}
                onChange={(v) => setBillNo(v.replace(/\s+/g, ""))}
                maxLength={32}
                error={err("billNo")}
              />
              <TextInput label="Bill date" type="date" name="saleDate" max={meta?.today} value={saleDate} onChange={setSaleDate} error={err("saleDate")} />
              {isSuper ? (
                <Dropdown
                  label="Branch"
                  className="sm:col-span-2 lg:col-span-4"
                  placeholder="Choose a branch…"
                  value={branchId}
                  onChange={setBranchId}
                  error={err("branchId")}
                  options={(meta?.branches ?? []).map((b) => ({ value: String(b.id), label: b.name, hint: b.address || undefined }))}
                />
              ) : null}
            </div>
          </Card>

          {/* ---------------- customer ---------------- */}
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
                <UserRound size={16} className="text-dash-700" aria-hidden="true" /> Customer
              </h2>
              {customer.id ? (
                <span className="flex items-center gap-2">
                  <Badge tone="green">
                    <UserCheck size={12} aria-hidden="true" /> Returning customer
                  </Badge>
                  <button
                    type="button"
                    className="text-[12.5px] font-semibold text-slate-500 hover:text-slate-900"
                    onClick={() => {
                      setCustomer(EMPTY_CUSTOMER);
                      setProfile(null);
                      nameRef.current?.focus();
                    }}
                  >
                    Change
                  </button>
                </span>
              ) : customer.name.trim().length >= 2 ? (
                <Badge tone="amber">
                  <UserPlus size={12} aria-hidden="true" /> New customer
                </Badge>
              ) : null}
            </div>
            <div className="grid gap-4 md:grid-cols-[1.2fr_1fr_1fr]">
              <CustomerField
                ref={nameRef}
                label="Customer name"
                name="name"
                kind="name"
                autoFocus={!editId}
                placeholder="Search or type a new name"
                value={customer.name}
                onChange={(v) => setCustomer((c) => ({ ...c, name: v }))}
                onPick={pickCustomer}
                active={!customer.id}
                error={err("customer.name")}
              />
              <CustomerField
                label="Phone number"
                optional
                name="phone"
                kind="phone"
                inputMode="tel"
                prefix="+91"
                placeholder="10-digit mobile"
                value={customer.phone}
                onChange={(v) => {
                  setCustomer((c) => (c.id && c.hadPhone && normalizePhone(v) !== c.phone ? { ...c, id: null, phone: v, hadPhone: false, photo: "" } : { ...c, phone: v }));
                  if (customer.id && customer.hadPhone) setProfile(null);
                }}
                onPick={pickCustomer}
                active={!customer.id}
                error={err("customer.phone")}
              />
              <TextInput label="Village / area" optional name="village" value={customer.village} onChange={(v) => setCustomer((c) => ({ ...c, village: v }))} maxLength={160} />
              <div className="md:col-span-3">
                <PhotoUpload value={customer.photo} onChange={(url) => setCustomer((c) => ({ ...c, photo: url }))} error={err("customer.photo")} />
              </div>
            </div>

            {profile && customer.id === profile.customer.id && <PurchaseHistory profile={profile} onRepeat={(s) => fillFromSale(s, false)} editingId={editId} />}
          </Card>

          {/* ---------------- items ---------------- */}
          <Card className="p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-slate-900">
                <ReceiptText size={16} className="text-dash-700" aria-hidden="true" /> Feed bags
              </h2>
              {err("items") && <span className="text-[12.5px] font-medium text-red-600">{err("items")}</span>}
            </div>

            {meta && catalogue.length === 0 && (
              <p className="mb-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-[12.5px] text-slate-600 ring-1 ring-slate-100">
                {isSuper ? (
                  <>
                    No feed types yet. Add them under{" "}
                    <Link href="/billing/stock" className="font-semibold text-dash-700 underline">
                      Stock
                    </Link>{" "}
                    so the counter can pick them and track stock. You can still type any feed name.
                  </>
                ) : (
                  "Feed types haven't been set up yet — type the feed name."
                )}
              </p>
            )}

            <div className="hidden grid-cols-[minmax(0,1fr)_72px_76px_108px_108px_36px] gap-3 px-1 pb-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-slate-400 md:grid">
              <span>Feed</span>
              <span>Kg/bag</span>
              <span>Bags</span>
              <span>Rate / bag</span>
              <span className="text-right">Amount</span>
              <span />
            </div>
            <ul className="space-y-3">
              {rows.map((r, i) => {
                const amount = (Number(r.bags) > 0 ? Number(r.bags) : 0) * ((toPaise(r.rate) ?? 0) / 100);
                const avail = r.productId ? available(r.productId) : null;
                const sameFeed = r.productId ? rows.filter((x) => x.productId === r.productId).reduce((a, x) => a + (Number(x.bags) || 0), 0) : 0;
                const short = avail !== null && sameFeed > avail;
                return (
                  <li key={r.key} className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50/70 p-3 ring-1 ring-slate-100 md:grid-cols-[minmax(0,1fr)_72px_76px_108px_108px_36px] md:items-start md:bg-transparent md:p-0 md:ring-0">
                    <FeedField
                      className="col-span-2 md:col-span-1"
                      catalogue={catalogue}
                      others={meta?.products ?? []}
                      branchId={branchNum}
                      value={r.productName}
                      onChange={(v) => {
                        const match = catalogue.find((c) => c.name.toLowerCase() === v.trim().toLowerCase());
                        setRow(r.key, { productName: v, productId: match ? match.id : null });
                      }}
                      onPickProduct={(p) => pickProduct(r.key, p)}
                      onCommit={(name) => {
                        if (name.trim()) setRows((rs) => rs.map((x) => (x.key === r.key && !x.rate ? { ...x, rate: lastRate(name) } : x)));
                      }}
                      error={err(`items.${i}.productName`)}
                      note={
                        avail !== null ? (
                          short ? (
                            <span className="font-medium text-amber-700">Only {formatNumber(Math.max(avail, 0))} bags in stock at this branch</span>
                          ) : (
                            <span className="text-slate-500">{formatNumber(avail)} bags in stock</span>
                          )
                        ) : null
                      }
                    />
                    <CellInput label="Bag (kg)" inputMode="decimal" placeholder="—" value={r.bagSizeKg} onChange={(v) => setRow(r.key, { bagSizeKg: v })} error={err(`items.${i}.bagSizeKg`)} />
                    <CellInput label="Bags" inputMode="numeric" placeholder="0" value={r.bags} onChange={(v) => setRow(r.key, { bags: v.replace(/[^\d]/g, "") })} error={err(`items.${i}.bags`)} />
                    <CellInput label="Rate / bag" inputMode="decimal" prefix="₹" placeholder="0" value={r.rate} onChange={(v) => setRow(r.key, { rate: v.replace(/[^\d.]/g, "") })} error={err(`items.${i}.rate`)} />
                    <div className="flex items-center justify-between gap-2 md:block">
                      <span className="text-[12px] font-semibold text-slate-500 md:hidden">Amount</span>
                      <p className="py-2.5 text-right text-[15px] font-semibold tabular-nums text-slate-900">{formatMoney(amount)}</p>
                    </div>
                    <div className="flex justify-end md:block">
                      <button type="button" onClick={() => removeRow(r.key)} className="rounded-lg p-2.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600" aria-label={`Remove line ${i + 1}`}>
                        <Trash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={addRow}
              disabled={rows.length >= MAX_ITEMS}
              className="mt-4 inline-flex items-center gap-2 rounded-xl border border-dashed border-dash-300 px-4 py-2.5 text-[13.5px] font-semibold text-dash-700 transition-colors hover:border-dash-500 hover:bg-dash-100/50 disabled:opacity-40"
            >
              <Plus size={16} aria-hidden="true" /> Add another feed
            </button>
          </Card>

          {/* ---------------- more ---------------- */}
          <Card className="p-5 sm:p-6">
            <h2 className="mb-4 text-[15px] font-semibold text-slate-900">Other details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {!isSuper && <TextInput label="Branch" name="branch" value={branchName ?? ""} onChange={() => {}} disabled />}
              <TextInput label="Vehicle number" optional name="vehicleNo" placeholder="e.g. AP 16 AB 1234" value={vehicleNo} onChange={setVehicleNo} maxLength={20} error={err("vehicleNo")} />
              <label className="block sm:col-span-2">
                <span className="mb-1.5 flex items-baseline justify-between text-[13px] font-semibold text-slate-700">
                  Notes <span className="text-[11.5px] font-medium text-slate-400">Optional</span>
                </span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anything to remember about this sale (printed on the bill)"
                  className="block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[14px] text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04)] placeholder:text-slate-400 hover:border-slate-300 focus:border-dash-500 focus:outline-none focus:ring-4 focus:ring-dash-500/10"
                />
              </label>
            </div>
          </Card>
        </div>

        {/* ---------------- summary / payment ---------------- */}
        <div className="xl:sticky xl:top-24">
          <Card className="overflow-hidden">
            <div className="bg-zinc-900 px-6 py-5 text-white">
              <p className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-400">
                Bill total <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] tracking-[0.08em] text-zinc-200">{BRANDS.find((b) => b.value === brand)?.label}</span>
              </p>
              <p className="mt-1 text-[36px] font-bold leading-none tracking-[-0.03em] tabular-nums">{formatMoney(totals.total)}</p>
              <p className="mt-2 text-[13px] text-zinc-400">
                {formatNumber(totals.bags)} bag{totals.bags === 1 ? "" : "s"} · {rows.filter((r) => r.productName.trim()).length} feed line(s)
              </p>
            </div>
            <div className="space-y-4 p-6">
              <dl className="space-y-2 text-[14px]">
                <div className="flex justify-between text-slate-600">
                  <dt>Subtotal</dt>
                  <dd className="tabular-nums">{formatMoney(totals.subtotal)}</dd>
                </div>
              </dl>
              <TextInput label="Discount" optional name="discount" inputMode="decimal" prefix="₹" placeholder="0" value={discount} onChange={(v) => setDiscount(v.replace(/[^\d.]/g, ""))} error={err("discount")} />

              <fieldset>
                <legend className="mb-2 text-[13px] font-semibold text-slate-700">Payment mode</legend>
                <div className="grid grid-cols-2 gap-2">
                  {modes.map((m) => (
                    <button
                      key={m.value}
                      type="button"
                      aria-pressed={mode === m.value}
                      onClick={() => {
                        setMode(m.value);
                        if (!paidTouched) setPaid("");
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold ring-1 ring-inset transition-all ${
                        mode === m.value ? "bg-zinc-900 text-white shadow-[0_1px_2px_rgba(0,0,0,0.2)] ring-zinc-900" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300"
                      }`}
                    >
                      <span className={mode === m.value ? "text-white/80" : "text-slate-400"}>{PAYMENT_ICONS[m.value]}</span>
                      {m.value === "credit" ? "Credit" : m.label}
                    </button>
                  ))}
                </div>
                {err("paymentMode") ? (
                  <p className="mt-1.5 text-[12.5px] font-medium text-red-600">{err("paymentMode")}</p>
                ) : editId ? (
                  <p className="mt-1.5 text-[12.5px] text-slate-500">To take money for this bill, use “Mark as paid” or “Part payment” on the bill.</p>
                ) : mode !== "credit" ? (
                  <p className="mt-1.5 text-[12.5px] text-slate-500">Paid bills can&apos;t be edited after saving — only credit bills can.</p>
                ) : null}
              </fieldset>

              {mode === "credit" && (
                <div className="rounded-xl bg-violet-50/60 p-3.5 ring-1 ring-violet-100">
                  <TextInput
                    label="Interest per month"
                    name="interestRate"
                    inputMode="decimal"
                    prefix="%"
                    placeholder="0"
                    value={interest}
                    onChange={(v) => setInterest(v.replace(/[^\d.]/g, ""))}
                    error={err("interestRate")}
                    hint={`Per month (0 – ${MAX_INTEREST}%). Leave empty for no interest.`}
                  />
                  <Dropdown
                    className="mt-3"
                    label="How interest is worked out"
                    value={method}
                    onChange={setInterestMethod}
                    error={err("interestMethod")}
                    options={INTEREST_METHODS.map((m) => ({ value: m.value, label: m.label, hint: m.hint }))}
                  />
                </div>
              )}

              {mode !== "cash" && mode !== "credit" && (
                <TextInput label={mode === "upi" ? "UPI transaction ID" : "Reference number"} optional name="paymentRef" value={paymentRef} onChange={setPaymentRef} maxLength={64} />
              )}

              <TextInput
                label={mode === "credit" ? "Advance paid now" : "Amount received now"}
                name="amountPaid"
                inputMode="decimal"
                prefix="₹"
                value={paidTouched ? paid : String(paidValue)}
                onChange={(v) => {
                  setPaidTouched(true);
                  setPaid(v.replace(/[^\d.]/g, ""));
                }}
                error={err("amountPaid")}
                hint={
                  paidTouched ? (
                    <button
                      type="button"
                      className="font-semibold text-dash-700 hover:underline"
                      onClick={() => {
                        setPaidTouched(false);
                        setPaid("");
                      }}
                    >
                      Reset to {mode === "credit" ? "₹0" : "full amount"}
                    </button>
                  ) : undefined
                }
              />
              {laterPaid > 0 && (
                <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-[12.5px] text-slate-600 ring-1 ring-slate-100">
                  {formatMoney(laterPaid)} received later is kept on this bill (see Payments & interest on the bill page).
                </p>
              )}

              <div className={`flex items-center justify-between rounded-xl px-4 py-3 ${due > 0 ? "bg-amber-50 text-amber-900 ring-1 ring-amber-200" : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"}`}>
                <span className="text-[13px] font-semibold">{due > 0 ? (mode === "credit" ? "On credit" : "Balance due") : "Fully paid"}</span>
                <span className="text-lg font-bold tabular-nums">{formatMoney(due)}</span>
              </div>

              <Button type="submit" loading={saving} disabled={!meta || loading} className="w-full !py-3.5 !text-[15px]" icon={<CheckCircle2 size={18} aria-hidden="true" />}>
                {editId ? "Save changes" : "Save bill"}
              </Button>
              <p className="text-center text-[12px] text-slate-400">
                Shortcut: <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans text-[11px]">Ctrl</kbd> +{" "}
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-sans text-[11px]">Enter</kbd>
              </p>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        open={!!saved}
        onClose={reset}
        title="Bill saved"
        footer={
          <>
            <Button variant="secondary" onClick={() => saved && router.push(`/billing/sales/${saved.id}`)}>
              View bill
            </Button>
            <Button variant="secondary" icon={<Printer size={16} aria-hidden="true" />} onClick={() => saved && router.push(`/billing/sales/${saved.id}?print=1`)}>
              Print
            </Button>
            <Button autoFocus icon={<Plus size={16} aria-hidden="true" />} onClick={reset}>
              New bill
            </Button>
          </>
        }
      >
        {saved && (
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 flex-none items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 size={26} aria-hidden="true" />
            </span>
            <div className="text-[14px] text-slate-600">
              <p className="font-display text-xl font-bold text-slate-900">{saved.billNo}</p>
              <p className="mt-1">
                {saved.customerName}
                {saved.customerPhone && ` · ${formatPhone(saved.customerPhone)}`} · {formatNumber(saved.totalBags)} bags
              </p>
              <p className="mt-3 text-[15px]">
                Total <strong className="text-slate-900">{formatMoney(saved.total)}</strong>
                {saved.due > 0 ? (
                  <>
                    {" "}
                    · {saved.paymentMode === "credit" ? "On credit" : "Due"} <strong className="text-amber-700">{formatMoney(saved.due)}</strong>
                    {saved.interestRate > 0 && ` at ${saved.interestRate}%/month (${interestMethodShort(saved.interestMethod)})`}
                  </>
                ) : (
                  " · Paid in full"
                )}
              </p>
            </div>
          </div>
        )}
      </Modal>
    </form>
  );
}

/* ====================================================================== */

function CellInput({
  label,
  error,
  className = "",
  onChange,
  prefix,
  ...rest
}: { label: string; error?: string; className?: string; onChange: (v: string) => void; prefix?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "className" | "prefix">) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-[12px] font-semibold text-slate-500 md:sr-only">{label}</span>
      <span className="relative block">
        {prefix && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[14px] text-slate-400">{prefix}</span>}
        <input
          {...rest}
          aria-label={label}
          aria-invalid={error ? true : undefined}
          onChange={(e) => onChange(e.target.value)}
          className={`block w-full rounded-xl border bg-white py-2.5 text-[14px] tabular-nums text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04)] placeholder:text-slate-300 focus:outline-none focus:ring-4 ${prefix ? "pl-7 pr-3" : "px-3"} ${
            error ? "border-red-400 focus:border-red-500 focus:ring-red-500/15" : "border-slate-200 hover:border-slate-300 focus:border-dash-500 focus:ring-dash-500/10"
          }`}
        />
      </span>
      {error && <span className="mt-1 block text-[12px] font-medium text-red-600">{error}</span>}
    </label>
  );
}


type FeedOption = { key: string; label: string; group: string; product?: FeedProduct; stock?: number };

/** Feed picker: the super admin's feed types (grouped, with stock at this branch) + other names; free text allowed. */
function FeedField({
  value,
  onChange,
  onPickProduct,
  onCommit,
  catalogue,
  others,
  branchId,
  error,
  note,
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  onPickProduct: (p: FeedProduct) => void;
  /** Called when a feed is picked or the field is left (fills the remembered rate). */
  onCommit: (name: string) => void;
  catalogue: FeedProduct[];
  others: string[];
  branchId: number;
  error?: string;
  note?: React.ReactNode;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useRef(`feeds-${Math.random().toString(36).slice(2, 8)}`).current;
  const q = value.trim().toLowerCase();

  const all: FeedOption[] = useMemo(
    () => [
      ...catalogue.map((p) => ({ key: `p${p.id}`, label: p.name, group: p.category, product: p, stock: branchId ? (p.stock[branchId] ?? 0) : undefined })),
      ...others.map((name) => ({ key: `o${name}`, label: name, group: "Other feeds" })),
    ],
    [catalogue, others, branchId]
  );
  const exact = all.some((o) => o.label.toLowerCase() === q);
  const matches = q && !exact ? all.filter((o) => o.label.toLowerCase().includes(q)) : all;
  const show = open && matches.length > 0;

  const pick = (o: FeedOption) => {
    if (o.product) onPickProduct(o.product);
    else onChange(o.label);
    setOpen(false);
    onCommit(o.label);
  };

  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-[12px] font-semibold text-slate-500 md:sr-only">Feed</span>
      <span className="relative block">
        <Package size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          ref={inputRef}
          role="combobox"
          aria-label="Feed"
          aria-expanded={show}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={show ? `${listId}-${hi}` : undefined}
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          placeholder="Choose or type a feed"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
            setHi(0);
          }}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            onCommit(value);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              if (!open) setOpen(true);
              else setHi((h) => Math.min(h + 1, matches.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setHi((h) => Math.max(h - 1, 0));
            } else if (e.key === "Enter" && show) {
              e.preventDefault();
              pick(matches[hi]);
            } else if (e.key === "Escape" && show) {
              e.preventDefault();
              setOpen(false);
            }
          }}
          className={`block w-full rounded-xl border bg-white py-2.5 pl-9 pr-9 text-[14px] text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.04)] placeholder:text-slate-400 focus:outline-none focus:ring-4 ${
            error ? "border-red-400 focus:border-red-500 focus:ring-red-500/15" : "border-slate-200 hover:border-slate-300 focus:border-dash-500 focus:ring-dash-500/10"
          }`}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onMouseDown={(e) => {
            e.preventDefault();
            setOpen((o) => !o);
            inputRef.current?.focus();
          }}
          className="absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400 hover:text-slate-700"
        >
          <ChevronDown size={16} className={`transition-transform ${show ? "rotate-180" : ""}`} />
        </button>
        {show && (
          <ul
            id={listId}
            role="listbox"
            aria-label="Feeds"
            className="absolute left-0 right-0 top-full z-30 mt-1.5 max-h-80 min-w-[300px] overflow-y-auto rounded-xl bg-white p-1 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.25)] ring-1 ring-slate-200"
          >
            {matches.map((o, i) => (
              <FeedOptionRow key={o.key} o={o} i={i} listId={listId} hi={hi} setHi={setHi} pick={pick} selected={o.label === value} header={i === 0 || matches[i - 1].group !== o.group ? o.group : null} />
            ))}
          </ul>
        )}
      </span>
      {error ? (
        <span className="mt-1 block text-[12px] font-medium text-red-600">{error}</span>
      ) : q && !exact && matches.length === 0 && open ? (
        <span className="mt-1 block text-[12px] text-slate-500">Not in the feed list — it will be saved as typed (no stock tracking).</span>
      ) : note ? (
        <span className="mt-1 block text-[12px]">{note}</span>
      ) : null}
    </label>
  );
}

function FeedOptionRow({
  o,
  i,
  listId,
  hi,
  setHi,
  pick,
  selected,
  header,
}: {
  o: FeedOption;
  i: number;
  listId: string;
  hi: number;
  setHi: (i: number) => void;
  pick: (o: FeedOption) => void;
  selected: boolean;
  header: string | null;
}) {
  const typeLabel = o.product ? o.product.typeName : o.label;
  return (
    <>
      {header && (
        <li role="presentation" className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">
          {header}
        </li>
      )}
      <li
        id={`${listId}-${i}`}
        role="option"
        aria-selected={selected}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => pick(o)}
        onMouseEnter={() => setHi(i)}
        className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-[13.5px] ${i === hi ? "bg-slate-100" : ""}`}
      >
        <span className="min-w-0">
          <span className="block truncate font-medium text-slate-800">{typeLabel}</span>
          {o.product && (o.product.bagSizeKg || o.product.rate) ? (
            <span className="block text-[12px] text-slate-500">
              {o.product.bagSizeKg ? `${o.product.bagSizeKg} kg bag` : ""}
              {o.product.bagSizeKg && o.product.rate ? " · " : ""}
              {o.product.rate ? `${formatMoney(o.product.rate)} / bag` : ""}
            </span>
          ) : null}
        </span>
        <span className="flex flex-none items-center gap-2">
          {o.stock !== undefined && <Badge tone={o.stock <= 0 ? "red" : o.stock < 10 ? "amber" : "green"}>{o.stock <= 0 ? "Out of stock" : `${formatNumber(o.stock)} in stock`}</Badge>}
          {selected && <Check size={15} aria-hidden="true" className="text-slate-900" />}
        </span>
      </li>
    </>
  );
}

/** Name / phone input with live customer suggestions. */
const CustomerField = forwardRef<
  HTMLInputElement,
  {
    label: string;
    optional?: boolean;
    name: string;
    kind: "phone" | "name";
    value: string;
    onChange: (v: string) => void;
    onPick: (c: CustomerSummary) => void;
    active: boolean;
    error?: string;
    placeholder?: string;
    prefix?: string;
    inputMode?: "tel" | "text";
    autoFocus?: boolean;
  }
>(function CustomerField({ label, optional, name, kind, value, onChange, onPick, active, error, placeholder, prefix, inputMode, autoFocus }, ref) {
  const [results, setResults] = useState<CustomerSummary[]>([]);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const [searching, setSearching] = useState(false);
  const seq = useRef(0);

  useEffect(() => {
    if (!active) {
      setResults([]);
      return;
    }
    const q = value.trim();
    const enough = kind === "phone" ? q.replace(/\D/g, "").length >= 3 : q.length >= 2;
    if (!enough) {
      setResults([]);
      return;
    }
    const id = ++seq.current;
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const r = await api<CustomerSummary[]>(`/api/billing/customers?limit=6&q=${encodeURIComponent(q)}`);
        if (id === seq.current) {
          setResults(r);
          setHi(0);
        }
      } catch {
        if (id === seq.current) setResults([]);
      } finally {
        if (id === seq.current) setSearching(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [value, kind, active]);

  const show = open && active && results.length > 0;
  const pick = (c: CustomerSummary) => {
    onPick(c);
    setOpen(false);
    setResults([]);
  };

  return (
    <div className="relative">
      <TextInput
        ref={ref}
        label={label}
        optional={optional}
        name={name}
        value={value}
        placeholder={placeholder}
        prefix={prefix}
        inputMode={inputMode}
        autoFocus={autoFocus}
        autoComplete="off"
        role="combobox"
        aria-expanded={show}
        aria-controls={`${name}-suggestions`}
        aria-autocomplete="list"
        onChange={(v) => {
          onChange(v);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (!show) return;
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setHi((h) => Math.min(h + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setHi((h) => Math.max(h - 1, 0));
          } else if (e.key === "Enter") {
            e.preventDefault();
            pick(results[hi]);
          } else if (e.key === "Escape") setOpen(false);
        }}
        error={error}
        hint={searching ? "Searching…" : undefined}
      />
      {show && (
        <ul
          id={`${name}-suggestions`}
          role="listbox"
          className="absolute left-0 right-0 top-full z-20 mt-1.5 max-h-80 min-w-[300px] overflow-y-auto rounded-2xl bg-white p-1.5 shadow-[0_24px_48px_-16px_rgba(15,23,42,0.28)] ring-1 ring-slate-200"
        >
          <li className="px-3 pb-1.5 pt-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-slate-400">Existing customers</li>
          {results.map((c, i) => (
            <li key={c.id} role="option" aria-selected={i === hi}>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pick(c)}
                onMouseEnter={() => setHi(i)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left ${i === hi ? "bg-dash-100/60" : ""}`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {c.photo ? (
                    <img src={c.photo} alt="" className="h-8 w-8 flex-none rounded-full object-cover" />
                  ) : (
                    <span className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-slate-100 text-[12px] font-semibold text-slate-500">{c.name.charAt(0).toUpperCase()}</span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold text-slate-900">{c.name}</span>
                    <span className="block truncate text-[12.5px] text-slate-500">
                      {c.phone ? formatPhone(c.phone) : "No phone"}
                      {c.village && ` · ${c.village}`}
                    </span>
                  </span>
                </span>
                <span className="flex-none text-right text-[12px] text-slate-500">
                  {c.bills ? (
                    <>
                      {c.bills} bill{c.bills === 1 ? "" : "s"}
                      <br />
                      {c.lastPurchase && `Last ${formatDay(c.lastPurchase)}`}
                    </>
                  ) : (
                    "New here"
                  )}
                  {c.due > 0 && <span className="block font-semibold text-amber-700">Due {formatMoney(c.due)}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});

/** Returning customer: totals + last bills with a "repeat" button. */
function PurchaseHistory({ profile, onRepeat, editingId }: { profile: Profile; onRepeat: (s: Sale) => void; editingId?: number }) {
  const { customer: c, sales } = profile;
  const recent = sales.filter((s) => s.id !== editingId).slice(0, 5);
  return (
    <div className="mt-5 border-t border-slate-100 pt-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Bills", value: formatNumber(c.bills) },
          { label: "Bags bought", value: formatNumber(c.bags) },
          { label: "Total spent", value: formatMoney(c.spent) },
          { label: "Balance due", value: formatMoney(c.due), warn: c.due > 0 },
        ].map((s) => (
          <div key={s.label} className={`rounded-xl px-3.5 py-3 ring-1 ${s.warn ? "bg-amber-50 ring-amber-200" : "bg-slate-50 ring-slate-100"}`}>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-500">{s.label}</p>
            <p className={`mt-0.5 font-display text-[17px] font-bold tabular-nums ${s.warn ? "text-amber-800" : "text-slate-900"}`}>{s.value}</p>
          </div>
        ))}
      </div>
      {c.notes && <p className="mt-3 rounded-xl bg-amber-50 ring-1 ring-amber-100 px-3.5 py-2.5 text-[13px] text-slate-700">📝 {c.notes}</p>}
      <div className="mt-4">
        <p className="mb-2 flex items-center gap-2 text-[12.5px] font-semibold text-slate-500">
          <History size={14} aria-hidden="true" /> Previous purchases
          <Link href={`/billing/customers/${c.id}`} className="ml-auto font-semibold text-dash-700 hover:underline">
            Full history
          </Link>
        </p>
        {recent.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-[13px] text-slate-500">No earlier bills at this branch.</p>
        ) : (
          <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-100">
            {recent.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-3.5 py-2.5 text-[13px]">
                <span className="w-24 flex-none font-medium text-slate-900">{formatDay(s.saleDate)}</span>
                <span className="min-w-0 flex-1 truncate text-slate-600">{s.items.map((i) => `${i.productName} × ${i.bags}`).join(", ")}</span>
                <span className="tabular-nums font-semibold text-slate-900">{formatMoney(s.total)}</span>
                {s.due > 0 && <Badge tone="amber">Due {formatMoney(s.due)}</Badge>}
                <button type="button" onClick={() => onRepeat(s)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-dash-700 hover:bg-dash-100/60">
                  <Repeat2 size={14} aria-hidden="true" /> Repeat
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
