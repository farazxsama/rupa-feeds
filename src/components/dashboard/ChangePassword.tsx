"use client";

import { useState, type FormEvent } from "react";
import { KeyRound } from "lucide-react";
import { AdminApiError, api, errorMessage } from "@/components/admin/api";
import { useToast } from "@/components/admin/Toast";
import { Button, Card } from "@/components/admin/ui";
import { TextInput } from "./inputs";

/** "Change my password" card, used by both dashboards. */
export function ChangePassword() {
  const toast = useToast();
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr({});
    try {
      await api("/api/admin/account/password", { method: "POST", body: pw });
      setPw({ current: "", next: "", confirm: "" });
      toast.success("Password changed", "Use the new password next time you sign in.");
    } catch (e2) {
      if (e2 instanceof AdminApiError) setErr(e2.fields);
      toast.error("Password not changed", errorMessage(e2));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-dash-100 text-dash-700">
          <KeyRound size={18} aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-base font-bold text-slate-900">Change password</h2>
          <p className="text-[13px] text-slate-500">At least 10 characters, with a letter and a number.</p>
        </div>
      </div>
      <form onSubmit={submit} noValidate className="mt-5 grid gap-4 sm:grid-cols-3">
        <TextInput label="Current password" type="password" autoComplete="current-password" value={pw.current} onChange={(v) => setPw({ ...pw, current: v })} error={err.current} />
        <TextInput label="New password" type="password" autoComplete="new-password" value={pw.next} onChange={(v) => setPw({ ...pw, next: v })} error={err.next} />
        <TextInput label="Repeat new password" type="password" autoComplete="new-password" value={pw.confirm} onChange={(v) => setPw({ ...pw, confirm: v })} error={err.confirm} />
        <div className="sm:col-span-3">
          <Button type="submit" loading={busy}>
            Update password
          </Button>
        </div>
      </form>
    </Card>
  );
}
