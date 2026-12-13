"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AdminApiError, errorMessage } from "@/components/admin/api";
import { Button, Modal, Notice } from "@/components/admin/ui";
import { TextInput } from "@/components/dashboard/inputs";
import { Dropdown } from "@/components/dashboard/Dropdown";
import { PAYMENT_ICONS } from "./controls";
import { RECEIPT_MODES, formatMoney } from "@/lib/billing/shared";

export type PaymentDraft = { id?: number; amount: string; paidOn: string; mode: string; note: string };

/** Add or correct a payment (amount, date, mode, note). `onSave` throws to show errors. */
export function PaymentModal({
  draft,
  onClose,
  onSave,
  today,
  minDate,
  context,
  fullAmount,
  title,
}: {
  draft: PaymentDraft | null;
  onClose: () => void;
  onSave: (d: PaymentDraft) => Promise<void>;
  today: string;
  minDate?: string;
  context?: ReactNode;
  fullAmount?: number;
  title?: string;
}) {
  const [d, setD] = useState<PaymentDraft>({ amount: "", paidOn: today, mode: "cash", note: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [formErr, setFormErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (draft) {
      setD(draft);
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
            {draft?.id ? "Save changes" : "Save payment"}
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
            onChange={(v) => setD({ ...d, amount: v.replace(/[^\d.]/g, "") })}
            error={errs.amount}
            hint={
              fullAmount && fullAmount > 0 ? (
                <button type="button" className="font-semibold text-dash-700 hover:underline" onClick={() => setD({ ...d, amount: String(fullAmount) })}>
                  Full amount ({formatMoney(fullAmount)})
                </button>
              ) : undefined
            }
          />
          <TextInput label="Payment date" type="date" name="paidOn" min={minDate} max={today} value={d.paidOn} onChange={(v) => setD({ ...d, paidOn: v })} error={errs.paidOn} />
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
