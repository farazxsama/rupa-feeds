"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AdminApiError, errorMessage } from "@/components/admin/api";
import { Button, Modal, Notice } from "@/components/admin/ui";
import { TextInput } from "@/components/dashboard/inputs";
import { Dropdown } from "@/components/dashboard/Dropdown";
import { PAYMENT_ICONS } from "./controls";
import { RECEIPT_MODES, formatMoney } from "@/lib/billing/shared";

/** `full`: "mark as paid" — the amount follows the full balance on the chosen date. */
export type PaymentDraft = { id?: number; amount: string; paidOn: string; mode: string; note: string; full?: boolean };

/** Add or correct a payment (amount, date, mode, note). `onSave` throws to show errors. */
export function PaymentModal({
  draft,
  onClose,
  onSave,
  today,
  minDate,
  context,
  fullAmount,
  fullAmountOn,
  title,
}: {
  draft: PaymentDraft | null;
  onClose: () => void;
  onSave: (d: PaymentDraft) => Promise<void>;
  today: string;
  minDate?: string;
  context?: ReactNode;
  fullAmount?: number;
  /** Full balance as of a date (interest depends on the payment date). */
  fullAmountOn?: (date: string) => number;
  title?: string;
}) {
  const [d, setD] = useState<PaymentDraft>({ amount: "", paidOn: today, mode: "cash", note: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const fullOn = (date: string) => (fullAmountOn ? fullAmountOn(date) : (fullAmount ?? 0));
  const full = fullOn(d.paidOn);

  useEffect(() => {
    if (draft) {
      setD(draft.full ? { ...draft, amount: String(fullOn(draft.paidOn)) } : draft);
      setErrs({});
      setFormErr(null);
    }
  }, [draft]);

  const save = async () => {
    setBusy(true);
    setErrs({});
    setFormErr(null);
    try {
      await onSave(d);
      onClose();
    } catch (e) {
      if (e instanceof AdminApiError && Object.keys(e.fields).length) setErrs(e.fields);
      else setFormErr(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={!!draft}
      onClose={() => !busy && onClose()}
      title={title ?? (draft?.id ? "Edit payment" : "Record a payment")}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => void save()} loading={busy}>
            {draft?.id ? "Save changes" : d.full ? "Mark as paid" : "Save payment"}
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
        className="space-y-4"
      >
        {context && <p className="text-[14px] text-slate-600">{context}</p>}
        {formErr && <Notice tone="error" title="Not saved">{formErr}</Notice>}
        <div className="grid gap-4 sm:grid-cols-2">
          <TextInput
            label="Amount received"
            name="amount"
            inputMode="decimal"
            prefix="₹"
            autoFocus
            value={d.amount}
            onChange={(v) => setD({ ...d, amount: v.replace(/[^\d.]/g, ""), full: false })}
            error={errs.amount}
            hint={
              full > 0 ? (
                d.full && d.amount === String(full) ? (
                  <span className="text-slate-500">Full balance on this date — the bill will be marked paid.</span>
                ) : (
                  <button type="button" className="font-semibold text-dash-700 hover:underline" onClick={() => setD({ ...d, amount: String(full), full: true })}>
                    Full amount ({formatMoney(full)})
                  </button>
                )
              ) : undefined
            }
          />
          <TextInput label="Payment date" type="date" name="paidOn" min={minDate} max={today} value={d.paidOn} onChange={(v) => setD({ ...d, paidOn: v, ...(d.full && v ? { amount: String(fullOn(v)) } : {}) })} error={errs.paidOn} />
          <Dropdown
            label="Received by"
            value={d.mode}
            onChange={(v) => setD({ ...d, mode: v })}
            error={errs.mode}
            options={RECEIPT_MODES.map((m) => ({ value: m.value, label: m.label, icon: PAYMENT_ICONS[m.value] }))}
          />
          <TextInput label="Note" optional name="note" value={d.note} onChange={(v) => setD({ ...d, note: v })} maxLength={255} placeholder="e.g. UPI ref, cheque no." />
        </div>
        <button type="submit" hidden aria-hidden="true" />
      </form>
    </Modal>
  );
}
