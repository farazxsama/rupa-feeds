"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Boxes, PackagePlus, Pencil, Plus, Trash2 } from "lucide-react";
import { AdminApiError, api, errorMessage } from "@/components/admin/api";
import { useToast } from "@/components/admin/Toast";
import { Badge, Button, Card, ConfirmDialog, EmptyState, FormSkeleton, InfoTip, Modal, Notice, PageHeader } from "@/components/admin/ui";
import { TextInput } from "@/components/dashboard/inputs";
import { Dropdown } from "@/components/dashboard/Dropdown";
import { invalidateBillingMeta, useBillingMeta } from "./useBillingMeta";
import { FEED_CATEGORIES, formatDay, formatMoney, formatNumber, type FeedProduct, type StockMove } from "@/lib/billing/shared";

type Data = { catalogue: FeedProduct[]; moves: StockMove[] };
type ProductForm = { id?: number; category: string; customCategory: string; typeName: string; bagSizeKg: string; rate: string; isActive: boolean; sortOrder: string };
type StockForm = { branchId: string; productId: string; kind: "in" | "count"; qty: string; movedOn: string; note: string };

const OTHER = "__other";

/** Feed types (super admin adds / edits) and bags in stock per branch (staff: view only, their branch). */
export default function StockManager() {
  const toast = useToast();
  const { meta } = useBillingMeta();
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [product, setProduct] = useState<ProductForm | null>(null);
  const [stock, setStock] = useState<StockForm | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [delProduct, setDelProduct] = useState<FeedProduct | null>(null);
  const [delMove, setDelMove] = useState<StockMove | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<Data>("/api/billing/stock"));
      setError(null);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const isSuper = meta?.user.role === "super_admin";
  const branches = useMemo(() => meta?.branches ?? [], [meta]);
  const categories = useMemo(() => [...new Set([...FEED_CATEGORIES, ...(data?.catalogue ?? []).map((p) => p.category)])], [data]);

  const groups = useMemo(() => {
    const m = new Map<string, FeedProduct[]>();
    for (const p of data?.catalogue ?? []) m.set(p.category, [...(m.get(p.category) ?? []), p]);
    return [...m.entries()];
  }, [data]);

  const after = async (msg: string) => {
    toast.success(msg);
    invalidateBillingMeta();
    await load();
  };

  const saveProduct = async () => {
    if (!product) return;
    setBusy(true);
    setErrs({});
    const body = {
      category: product.category === OTHER ? product.customCategory : product.category,
      typeName: product.typeName,
      bagSizeKg: product.bagSizeKg || null,
      rate: product.rate || 0,
      isActive: product.isActive,
      sortOrder: Number(product.sortOrder) || 0,
    };
    try {
      if (product.id) await api(`/api/billing/catalogue/${product.id}`, { method: "PUT", body });
      else await api("/api/billing/catalogue", { method: "POST", body });
      setProduct(null);
      await after(product.id ? "Feed type updated" : "Feed type added");
    } catch (e) {
      if (e instanceof AdminApiError) setErrs({ ...e.fields, ...(e.fields.category && product.category === OTHER ? { customCategory: e.fields.category } : {}) });
      toast.error("Not saved", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const saveStock = async () => {
    if (!stock) return;
    setBusy(true);
    setErrs({});
    try {
      await api("/api/billing/stock", { method: "POST", body: { ...stock, branchId: Number(stock.branchId) || 0, productId: Number(stock.productId) || 0, qty: stock.qty === "" ? "" : Number(stock.qty) } });
      setStock(null);
      await after(stock.kind === "in" ? "Stock added" : "Stock count saved");
    } catch (e) {
      if (e instanceof AdminApiError) setErrs(e.fields);
      toast.error("Not saved", errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const removeProduct = async () => {
    if (!delProduct) return;
    try {
      await api(`/api/billing/catalogue/${delProduct.id}`, { method: "DELETE" });
      await after("Feed type deleted");
    } catch (e) {
      toast.error("Not deleted", errorMessage(e));
    } finally {
      setDelProduct(null);
    }
  };

  const removeMove = async () => {
    if (!delMove) return;
    try {
      await api(`/api/billing/stock/${delMove.id}`, { method: "DELETE" });
      await after("Stock entry removed");
    } catch (e) {
      toast.error("Not removed", errorMessage(e));
    } finally {
      setDelMove(null);
    }
  };

  const openProduct = (p?: FeedProduct) => {
    setErrs({});
    setProduct(
      p
        ? {
            id: p.id,
            category: categories.includes(p.category) ? p.category : OTHER,
            customCategory: categories.includes(p.category) ? "" : p.category,
            typeName: p.typeName,
            bagSizeKg: p.bagSizeKg ? String(p.bagSizeKg) : "",
            rate: p.rate ? String(p.rate) : "",
            isActive: p.isActive,
            sortOrder: String(p.sortOrder || ""),
          }
        : { category: FEED_CATEGORIES[0], customCategory: "", typeName: "", bagSizeKg: "", rate: "", isActive: true, sortOrder: "" }
    );
  };

  const openStock = (p?: FeedProduct, branchId?: number) => {
    setErrs({});
    setStock({ branchId: branchId ? String(branchId) : branches.length === 1 ? String(branches[0].id) : "", productId: p ? String(p.id) : "", kind: "in", qty: "", movedOn: meta?.today ?? "", note: "" });
  };

  if (error) {
    return (
      <Notice tone="error" title="Couldn't load stock" action={<Button variant="secondary" onClick={() => void load()}>Try again</Button>}>
        {error}
      </Notice>
    );
  }
  if (!data || !meta) return <FormSkeleton rows={5} />;

  const cols = isSuper ? branches : branches.filter((b) => b.id === meta.user.branchId);
  const cell = (n: number) => (
    <span className={`inline-flex min-w-[52px] justify-end rounded-lg px-2 py-1 font-semibold tabular-nums ${n <= 0 ? "bg-red-50 text-red-700" : n < 10 ? "bg-amber-50 text-amber-800" : "text-slate-900"}`}>{formatNumber(n)}</span>
  );

  return (
    <div>
      <PageHeader
        eyebrow={isSuper ? "All branches" : meta.user.branchName ?? "Your branch"}
        title="Stock"
        description={isSuper ? "Feed types for the counter and the bags in stock at each branch. Bills take bags out automatically." : "Bags in stock at your branch. Add the bags you receive; your bills take bags out automatically. Feed types are managed by the super admin."}
        info="Stock in hand = stock received or counted − bags sold on bills made after the feed's first stock entry at that branch. Editing or deleting a bill puts the bags back automatically. Red means out of stock, amber means fewer than 10 bags."
        actions={
          isSuper ? (
            <>
              <Button variant="secondary" icon={<Plus size={16} aria-hidden="true" />} onClick={() => openProduct()}>
                Add feed type
              </Button>
              <Button icon={<PackagePlus size={16} aria-hidden="true" />} onClick={() => openStock()} disabled={!data.catalogue.length}>
                Add stock
              </Button>
            </>
          ) : data.catalogue.length ? (
            <Button icon={<PackagePlus size={16} aria-hidden="true" />} onClick={() => openStock(undefined, meta.user.branchId ?? undefined)}>
              Add stock received
            </Button>
          ) : undefined
        }
      />

      {data.catalogue.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Boxes size={22} aria-hidden="true" />}
            title="No feed types yet"
            action={
              isSuper ? (
                <Button icon={<Plus size={16} aria-hidden="true" />} onClick={() => openProduct()}>
                  Add the first feed type
                </Button>
              ) : undefined
            }
          >
            {isSuper ? "Add the types of Floating, Sinking and Polyculture feed you sell (e.g. Floating feed – 2 mm Starter). Then add the bags each branch has." : "The super admin hasn't added feed types yet."}
          </EmptyState>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[13.5px]">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                  <th className="px-5 py-3">Feed type</th>
                  <th className="py-3 pr-4 text-right">Rate</th>
                  {cols.map((b) => (
                    <th key={b.id} className="py-3 pr-4 text-right">
                      {isSuper ? b.name : "In stock"}
                    </th>
                  ))}
                  {isSuper && cols.length > 1 && <th className="py-3 pr-4 text-right">Total</th>}
                  {isSuper && <th className="py-3 pr-5" />}
                </tr>
              </thead>
              {groups.map(([cat, items]) => (
                <tbody key={cat} className="divide-y divide-slate-100 border-b border-slate-100">
                  <tr className="bg-slate-50/70">
                    <th colSpan={3 + cols.length + (isSuper ? 1 : 0)} className="px-5 py-2 text-left text-[11.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                      {cat}
                    </th>
                  </tr>
                  {items.map((p) => {
                    const total = cols.reduce((a, b) => a + (p.stock[b.id] ?? 0), 0);
                    return (
                      <tr key={p.id} className={p.isActive ? "" : "opacity-60"}>
                        <td className="px-5 py-3">
                          <span className="font-semibold text-slate-900">{p.typeName}</span>
                          <span className="ml-2 text-[12px] text-slate-500">{p.bagSizeKg ? `${p.bagSizeKg} kg bag` : ""}</span>
                          {!p.isActive && (
                            <span className="ml-2">
                              <Badge>Hidden</Badge>
                            </span>
                          )}
                        </td>
                        <td className="py-3 pr-4 text-right tabular-nums text-slate-600">{p.rate ? formatMoney(p.rate) : "—"}</td>
                        {cols.map((b) => (
                          <td key={b.id} className="py-2 pr-4 text-right">
                            {isSuper || b.id === meta.user.branchId ? (
                              <button type="button" onClick={() => openStock(p, b.id)} className="rounded-lg hover:ring-1 hover:ring-slate-300" title={`Add stock at ${b.name}`}>
                                {cell(p.stock[b.id] ?? 0)}
                              </button>
                            ) : (
                              cell(p.stock[b.id] ?? 0)
                            )}
                          </td>
                        ))}
                        {isSuper && cols.length > 1 && <td className="py-3 pr-4 text-right font-bold tabular-nums text-slate-900">{formatNumber(total)}</td>}
                        {isSuper && (
                          <td className="whitespace-nowrap py-2 pr-5 text-right">
                            <button type="button" onClick={() => openProduct(p)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-900" aria-label={`Edit ${p.name}`}>
                              <Pencil size={14} aria-hidden="true" />
                            </button>
                            <button type="button" onClick={() => setDelProduct(p)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Delete ${p.name}`}>
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              ))}
            </table>
          </div>
        </Card>
      )}

      {data.moves.length > 0 && (
        <Card className="mt-6 overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
            <h2 className="text-[15px] font-semibold text-slate-900">Stock entries</h2>
            <InfoTip label="About stock entries">Stock received and stock counts, newest first. Bags sold on bills are not listed here; they are taken out automatically.</InfoTip>
          </div>
          <ul className="divide-y divide-slate-100">
            {data.moves.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-[13.5px]">
                <span className="w-24 flex-none font-medium text-slate-900">{formatDay(m.movedOn)}</span>
                <Badge tone={m.kind === "in" ? "green" : "violet"}>{m.kind === "in" ? "Received" : "Count correction"}</Badge>
                <span className="min-w-0 flex-1 truncate text-slate-700">
                  <strong className="font-semibold text-slate-900">{m.productName}</strong>
                  {isSuper && <> · {m.branchName}</>}
                  {m.note && <span className="text-slate-500"> · {m.note}</span>}
                </span>
                <span className={`font-semibold tabular-nums ${m.qty < 0 ? "text-red-600" : "text-emerald-700"}`}>
                  {m.qty > 0 ? "+" : ""}
                  {formatNumber(m.qty)} bags
                </span>
                <span className="text-[12px] text-slate-400">{m.createdByName}</span>
                {isSuper && (
                  <button type="button" onClick={() => setDelMove(m)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Remove stock entry">
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* feed type */}
      <Modal
        open={!!product}
        onClose={() => !busy && setProduct(null)}
        title={product?.id ? "Edit feed type" : "Add a feed type"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setProduct(null)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={() => void saveProduct()} loading={busy}>
              {product?.id ? "Save" : "Add feed type"}
            </Button>
          </>
        }
      >
        {product && (
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              void saveProduct();
            }}
          >
            <Dropdown
              label="Feed"
              value={product.category}
              onChange={(v) => setProduct({ ...product, category: v })}
              error={product.category === OTHER ? undefined : errs.category}
              options={[...categories.map((c) => ({ value: c, label: c })), { value: OTHER, label: "Other…", hint: "Type a new feed name" }]}
            />
            {product.category === OTHER ? (
              <TextInput label="New feed name" name="customCategory" value={product.customCategory} onChange={(v) => setProduct({ ...product, customCategory: v })} maxLength={60} error={errs.customCategory} />
            ) : (
              <div className="hidden sm:block" />
            )}
            <TextInput
              label="Type"
              name="typeName"
              className="sm:col-span-2"
              placeholder="e.g. 2 mm Starter, 4 mm Grower"
              value={product.typeName}
              onChange={(v) => setProduct({ ...product, typeName: v })}
              maxLength={80}
              error={errs.typeName}
              autoFocus
            />
            <TextInput label="Bag size" optional name="bagSizeKg" inputMode="decimal" prefix="kg" value={product.bagSizeKg} onChange={(v) => setProduct({ ...product, bagSizeKg: v.replace(/[^\d.]/g, "") })} error={errs.bagSizeKg} />
            <TextInput
              label="Usual rate per bag"
              optional
              name="rate"
              inputMode="decimal"
              prefix="₹"
              value={product.rate}
              onChange={(v) => setProduct({ ...product, rate: v.replace(/[^\d.]/g, "") })}
              error={errs.rate}
              hint="Filled in at the counter; staff can change it per bill."
            />
            <TextInput label="Order in lists" optional name="sortOrder" inputMode="numeric" value={product.sortOrder} onChange={(v) => setProduct({ ...product, sortOrder: v.replace(/[^\d-]/g, "") })} hint="Smaller numbers come first." />
            <label className="flex cursor-pointer items-center justify-between gap-3 self-end rounded-xl border border-slate-200 px-3.5 py-2.5">
              <span className="text-[13.5px] font-medium text-slate-700">Show at the counter</span>
              <input type="checkbox" className="peer sr-only" checked={product.isActive} onChange={(e) => setProduct({ ...product, isActive: e.target.checked })} />
              <span aria-hidden="true" className="relative h-5 w-9 flex-none rounded-full bg-zinc-200 transition-colors peer-checked:bg-emerald-500 peer-focus-visible:ring-4 peer-focus-visible:ring-zinc-500/15">
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${product.isActive ? "left-[18px]" : "left-0.5"}`} />
              </span>
            </label>
            <button type="submit" hidden aria-hidden="true" />
          </form>
        )}
      </Modal>

      {/* stock */}
      <Modal
        open={!!stock}
        onClose={() => !busy && setStock(null)}
        title={isSuper ? "Add stock" : "Add stock received"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setStock(null)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={() => void saveStock()} loading={busy}>
              Save
            </Button>
          </>
        }
      >
        {stock && (
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              void saveStock();
            }}
          >
            {isSuper && (
            <div className="sm:col-span-2">
              <span className="mb-1.5 block text-[13px] font-semibold text-slate-700">What happened?</span>
              <div role="radiogroup" className="grid grid-cols-2 gap-2">
                {(
                  [
                    { v: "in", label: "Bags received", hint: "Adds to the stock" },
                    { v: "count", label: "Stock count", hint: "Sets the stock to what you counted" },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.v}
                    type="button"
                    role="radio"
                    aria-checked={stock.kind === o.v}
                    onClick={() => setStock({ ...stock, kind: o.v })}
                    className={`rounded-xl px-3.5 py-2.5 text-left ring-1 ring-inset transition-all ${stock.kind === o.v ? "bg-zinc-900 text-white ring-zinc-900" : "bg-white text-slate-700 ring-slate-200 hover:bg-slate-50"}`}
                  >
                    <span className="block text-[13.5px] font-semibold">{o.label}</span>
                    <span className={`block text-[12px] ${stock.kind === o.v ? "text-zinc-300" : "text-slate-500"}`}>{o.hint}</span>
                  </button>
                ))}
              </div>
            </div>
            )}
            {isSuper ? (
              <Dropdown label="Branch" placeholder="Choose a branch…" value={stock.branchId} onChange={(v) => setStock({ ...stock, branchId: v })} error={errs.branchId} options={branches.map((b) => ({ value: String(b.id), label: b.name }))} />
            ) : (
              <TextInput label="Branch" name="branch" value={meta.user.branchName ?? ""} onChange={() => undefined} disabled />
            )}
            <Dropdown
              label="Feed type"
              placeholder="Choose a feed…"
              value={stock.productId}
              onChange={(v) => setStock({ ...stock, productId: v })}
              error={errs.productId}
              options={data.catalogue.map((p) => ({
                value: String(p.id),
                label: p.name,
                hint: stock.branchId ? `${formatNumber(p.stock[Number(stock.branchId)] ?? 0)} in stock now` : undefined,
              }))}
            />
            <TextInput
              label={stock.kind === "in" ? "Bags received" : "Bags counted"}
              name="qty"
              inputMode="numeric"
              value={stock.qty}
              onChange={(v) => setStock({ ...stock, qty: v.replace(/[^\d]/g, "") })}
              error={errs.qty}
              autoFocus
            />
            <TextInput label="Date" type="date" name="movedOn" max={meta.today} value={stock.movedOn} onChange={(v) => setStock({ ...stock, movedOn: v })} error={errs.movedOn} />
            <TextInput label="Note" optional name="note" className="sm:col-span-2" placeholder="e.g. lorry no., supplier invoice" value={stock.note} onChange={(v) => setStock({ ...stock, note: v })} maxLength={255} />
            <button type="submit" hidden aria-hidden="true" />
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={!!delProduct}
        title="Delete this feed type?"
        onClose={() => setDelProduct(null)}
        onConfirm={() => void removeProduct()}
        body={<>{delProduct?.name} will be removed. Feed types with stock entries or bills can&apos;t be deleted — switch off “Show at the counter” instead.</>}
      />
      <ConfirmDialog
        open={!!delMove}
        title="Remove this stock entry?"
        onClose={() => setDelMove(null)}
        onConfirm={() => void removeMove()}
        body={
          <>
            {delMove && `${delMove.qty > 0 ? "+" : ""}${delMove.qty} bags of ${delMove.productName} on ${formatDay(delMove.movedOn)}`} will be removed and the stock recalculated.
          </>
        }
      />
    </div>
  );
}
