"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { KeyRound, Trash2, UserPlus } from "lucide-react";
import { AdminApiError, api, errorMessage } from "./api";
import { useToast } from "./Toast";
import { Badge, Button, Card, ConfirmDialog, Notice, PageHeader, Skeleton, formatDate, inputCls } from "./ui";

type Admin = { id: number; username: string; createdAt: string; lastLoginAt: string | null };

function Input({ label, name, value, onChange, error, type = "password", autoComplete }: { label: string; name: string; value: string; onChange: (v: string) => void; error?: string; type?: string; autoComplete?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-slate-800">{label}</span>
      <input
        name={name}
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        className={inputCls(!!error)}
      />
      {error && <span className="mt-1.5 block text-sm font-medium text-red-600">{error}</span>}
    </label>
  );
}

export default function AccountSettings({ currentId }: { currentId: number }) {
  const toast = useToast();

  // change password
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErr, setPwErr] = useState<Record<string, string>>({});
  const [pwBusy, setPwBusy] = useState(false);

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwBusy(true);
    setPwErr({});
    try {
      await api("/api/admin/account/password", { method: "POST", body: pw });
      setPw({ current: "", next: "", confirm: "" });
      toast.success("Password changed");
    } catch (err) {
      if (err instanceof AdminApiError) setPwErr(err.fields);
      toast.error("Password not changed", errorMessage(err));
    } finally {
      setPwBusy(false);
    }
  };

  // admins
  const [admins, setAdmins] = useState<Admin[] | null>(null);
  const [listErr, setListErr] = useState<string | null>(null);
  const [nu, setNu] = useState({ username: "", password: "", confirm: "" });
  const [nuErr, setNuErr] = useState<Record<string, string>>({});
  const [nuBusy, setNuBusy] = useState(false);
  const [removing, setRemoving] = useState<Admin | null>(null);
  const [rmBusy, setRmBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setAdmins(await api<Admin[]>("/api/admin/account/users"));
    } catch (e) {
      setListErr(errorMessage(e));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const addAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setNuBusy(true);
    setNuErr({});
    try {
      await api("/api/admin/account/users", { method: "POST", body: nu });
      toast.success("Admin added", `${nu.username} can now sign in.`);
      setNu({ username: "", password: "", confirm: "" });
      await load();
    } catch (err) {
      if (err instanceof AdminApiError) setNuErr(err.fields);
      toast.error("Admin not added", errorMessage(err));
    } finally {
      setNuBusy(false);
    }
  };

  const removeAdmin = async () => {
    if (!removing) return;
    setRmBusy(true);
    try {
      await api(`/api/admin/account/users/${removing.id}`, { method: "DELETE" });
      toast.success("Admin removed");
      setRemoving(null);
      await load();
    } catch (e) {
      toast.error("Couldn't remove the admin", errorMessage(e));
    } finally {
      setRmBusy(false);
    }
  };

  return (
    <div>
      <PageHeader title="Account" description="Change your password and manage who can sign in to this dashboard." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <KeyRound size={18} className="text-pond-700" aria-hidden="true" /> Change password
          </h2>
          <form onSubmit={changePassword} className="mt-5 space-y-4" noValidate>
            <Input label="Current password" name="current" autoComplete="current-password" value={pw.current} onChange={(v) => setPw({ ...pw, current: v })} error={pwErr.current} />
            <Input label="New password" name="next" autoComplete="new-password" value={pw.next} onChange={(v) => setPw({ ...pw, next: v })} error={pwErr.next} />
            <Input label="Repeat new password" name="confirm" autoComplete="new-password" value={pw.confirm} onChange={(v) => setPw({ ...pw, confirm: v })} error={pwErr.confirm} />
            <p className="text-xs text-slate-500">At least 10 characters, with at least one letter and one number.</p>
            <Button type="submit" loading={pwBusy}>
              Change password
            </Button>
          </form>
        </Card>

        <Card className="p-6">
          <h2 className="flex items-center gap-2 font-semibold text-slate-900">
            <UserPlus size={18} className="text-pond-700" aria-hidden="true" /> Admin accounts
          </h2>
          {listErr && (
            <div className="mt-4">
              <Notice tone="error" title="Couldn't load admin accounts">
                {listErr}
              </Notice>
            </div>
          )}
          {!admins && !listErr && <Skeleton className="mt-4 h-24" />}
          {admins && (
            <ul className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200">
              {admins.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      {a.username} {a.id === currentId && <Badge tone="blue">You</Badge>}
                    </p>
                    <p className="text-xs text-slate-500">Last sign-in: {formatDate(a.lastLoginAt)}</p>
                  </div>
                  {a.id !== currentId && (
                    <button type="button" onClick={() => setRemoving(a)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label={`Remove ${a.username}`}>
                      <Trash2 size={16} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={addAdmin} className="mt-6 space-y-4 border-t border-slate-100 pt-5" noValidate>
            <p className="text-sm font-semibold text-slate-800">Add an admin</p>
            <Input label="Username" name="username" type="text" autoComplete="off" value={nu.username} onChange={(v) => setNu({ ...nu, username: v })} error={nuErr.username} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Password" name="password" autoComplete="new-password" value={nu.password} onChange={(v) => setNu({ ...nu, password: v })} error={nuErr.password} />
              <Input label="Repeat password" name="confirm" autoComplete="new-password" value={nu.confirm} onChange={(v) => setNu({ ...nu, confirm: v })} error={nuErr.confirm} />
            </div>
            <Button type="submit" variant="secondary" loading={nuBusy}>
              Add admin
            </Button>
          </form>
        </Card>
      </div>

      <ConfirmDialog
        open={!!removing}
        title="Remove this admin?"
        body={`${removing?.username} will no longer be able to sign in.`}
        confirmLabel="Remove"
        busy={rmBusy}
        onClose={() => setRemoving(null)}
        onConfirm={() => void removeAdmin()}
      />
    </div>
  );
}
