"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Building2, Pencil, ShieldCheck, Store, Trash2, UserPlus, Users } from "lucide-react";
import { AdminApiError, api, errorMessage } from "./api";
import { useToast } from "./Toast";
import { Badge, Button, Card, ConfirmDialog, EmptyState, InfoTip, Modal, Notice, PageHeader, Skeleton, formatDate } from "./ui";
import { Dropdown } from "@/components/dashboard/Dropdown";
import { ChangePassword } from "@/components/dashboard/ChangePassword";
import { TextInput } from "@/components/dashboard/inputs";
import type { BillingBranch, BillingMeta } from "@/lib/billing/shared";

type Role = "super_admin" | "staff";
type User = {
  id: number;
  username: string;
  name: string;
  role: Role;
  branchId: number | null;
  branchName: string | null;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
};
type Form = { username: string; fullName: string; role: Role; branchId: string; isActive: boolean; password: string; confirm: string };

const EMPTY: Form = { username: "", fullName: "", role: "staff", branchId: "", isActive: true, password: "", confirm: "" };

/** Users & account: change own password, and (super admin) manage super admins and branch counter staff. */
export default function AccountSettings({ currentId }: { currentId: number }) {
  const toast = useToast();
  const [users, setUsers] = useState<User[] | null>(null);
  const [branches, setBranches] = useState<BillingBranch[]>([]);
  const [listErr, setListErr] = useState<string | null>(null);

  const [editing, setEditing] = useState<User | "new" | null>(null);
  const [form, setForm] = useState<Form>(EMPTY);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<User | null>(null);
  const [rmBusy, setRmBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [u, meta] = await Promise.all([api<User[]>("/api/admin/account/users"), api<BillingMeta>("/api/billing/meta").catch(() => null)]);
      setUsers(u);
      if (meta) setBranches(meta.branches);
      setListErr(null);
    } catch (e) {
      setListErr(errorMessage(e));
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);

  const open = (u: User | "new") => {
    setErrs({});
    setEditing(u);
    setForm(
      u === "new"
        ? { ...EMPTY, branchId: branches.length === 1 ? String(branches[0].id) : "" }
        : { username: u.username, fullName: u.name, role: u.role, branchId: u.branchId ? String(u.branchId) : "", isActive: u.isActive, password: "", confirm: "" }
    );
  };

  const save = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!editing) return;
    setBusy(true);
    setErrs({});
    const body = { ...form, branchId: form.branchId ? Number(form.branchId) : null, password: form.password || undefined, confirm: form.password ? form.confirm : undefined };
    try {
      if (editing === "new") {
        await api("/api/admin/account/users", { method: "POST", body });
        toast.success("User added", `${form.username} can now sign in${form.role === "staff" ? " to the billing counter" : ""}.`);
      } else {
        await api(`/api/admin/account/users/${editing.id}`, { method: "PUT", body });
        toast.success("User updated");
      }
      setEditing(null);
      await load();
    } catch (err) {
      if (err instanceof AdminApiError) setErrs(err.fields);
      toast.error(editing === "new" ? "User not added" : "Changes not saved", errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!removing) return;
    setRmBusy(true);
    try {
      await api(`/api/admin/account/users/${removing.id}`, { method: "DELETE" });
      toast.success("User deleted", `${removing.username} can no longer sign in.`);
      setRemoving(null);
      await load();
    } catch (e) {
      toast.error("Not deleted", errorMessage(e));
    } finally {
      setRmBusy(false);
    }
  };

  const isSelf = editing !== null && editing !== "new" && editing.id === currentId;

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Manage"
        title="Users & account"
        description="Add counter staff for each branch, change roles or block access."
        info="Super admins manage the website and see billing for every branch. Counter staff sign in at /billing/login and only see the billing counter for their own branch."
        actions={
          <Button icon={<UserPlus size={16} aria-hidden="true" />} onClick={() => open("new")} disabled={!users}>
            Add user
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex items-center gap-3 border-b border-slate-100 px-6 py-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
            <Users size={16} aria-hidden="true" />
          </span>
          <h2 className="text-[15px] font-semibold text-slate-900">People who can sign in</h2>
          {users && <Badge tone="sky">{users.length}</Badge>}
        </div>
        {listErr ? (
          <div className="p-6">
            <Notice tone="error" title="Couldn't load users" action={<Button variant="secondary" onClick={() => void load()}>Retry</Button>}>
              {listErr}
            </Notice>
          </div>
        ) : !users ? (
          <div className="space-y-3 p-6">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="p-6">
            <EmptyState title="No users yet" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-[13.5px]">
              <thead className="bg-slate-50/80 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                <tr>
                  <th className="px-6 py-3">Person</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Branch</th>
                  <th className="px-4 py-3">Last sign-in</th>
                  <th className="px-6 py-3 text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className={u.isActive ? "" : "bg-slate-50/60 text-slate-400"}>
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {u.name} {u.id === currentId && <span className="ml-1 text-[12px] font-medium text-slate-400">(you)</span>}
                      </p>
                      <p className="text-[12.5px] text-slate-500">@{u.username}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      {u.role === "super_admin" ? (
                        <Badge tone="violet">
                          <ShieldCheck size={12} aria-hidden="true" /> Super admin
                        </Badge>
                      ) : (
                        <Badge tone="teal">
                          <Store size={12} aria-hidden="true" /> Counter staff
                        </Badge>
                      )}
                      {!u.isActive && (
                        <span className="ml-1.5">
                          <Badge tone="red">Disabled</Badge>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600">{u.role === "super_admin" ? "All branches" : u.branchName ?? <span className="text-red-600">Not assigned</span>}</td>
                    <td className="px-4 py-3.5 text-slate-500">{u.lastLoginAt ? formatDate(u.lastLoginAt) : "Never"}</td>
                    <td className="px-6 py-3.5">
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="ghost" icon={<Pencil size={14} aria-hidden="true" />} onClick={() => open(u)}>
                          Edit
                        </Button>
                        {u.id !== currentId && (
                          <Button size="sm" variant="ghost" className="!text-red-600 hover:!bg-red-50" icon={<Trash2 size={14} aria-hidden="true" />} onClick={() => setRemoving(u)}>
                            Delete
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ChangePassword />

      <Modal
        open={editing !== null}
        onClose={() => !busy && setEditing(null)}
        title={editing === "new" ? "Add a user" : "Edit user"}
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={() => void save()} loading={busy}>
              {editing === "new" ? "Add user" : "Save changes"}
            </Button>
          </>
        }
      >
        <form onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
          <TextInput label="Full name" name="fullName" value={form.fullName} onChange={(v) => setForm({ ...form, fullName: v })} error={errs.fullName} hint="Printed on bills as “Billed by”." />
          <TextInput label="Username" name="username" autoComplete="off" value={form.username} onChange={(v) => setForm({ ...form, username: v })} error={errs.username} />
          <Dropdown
            label={
              <span className="flex items-center gap-1.5">
                Role
                <InfoTip label="About roles" size={14}>
                  Counter staff: billing for one branch only, signs in at /billing/login. Super admin: the whole website, every branch and these users.
                </InfoTip>
              </span>
            }
            value={form.role}
            onChange={(v) => setForm({ ...form, role: v as Role })}
            error={errs.role}
            disabled={isSelf}
            options={[
              { value: "staff", label: "Counter staff", hint: "One branch · billing only", icon: <Store size={16} aria-hidden="true" /> },
              { value: "super_admin", label: "Super admin", hint: "Website + every branch + users", icon: <ShieldCheck size={16} aria-hidden="true" /> },
            ]}
          />
          {form.role === "staff" ? (
            <Dropdown
              label="Branch"
              placeholder="Choose a branch…"
              value={form.branchId}
              onChange={(v) => setForm({ ...form, branchId: v })}
              error={errs.branchId}
              options={branches.map((b) => ({ value: String(b.id), label: b.name, hint: b.isActive ? undefined : "Hidden on website", icon: <Building2 size={16} aria-hidden="true" /> }))}
            />
          ) : (
            <div className="flex items-end">
              <p className="flex w-full items-center gap-2 rounded-xl bg-violet-50 px-3.5 py-2.5 text-[13px] font-medium text-violet-800 ring-1 ring-inset ring-violet-100">
                <Building2 size={15} aria-hidden="true" /> Sees all branches
              </p>
            </div>
          )}
          {form.role === "staff" && branches.length === 0 && (
            <div className="sm:col-span-2">
              <Notice tone="warning" title="No branches yet">
                Add your branches under Lists → Branches (or import the built-in ones) before adding counter staff.
              </Notice>
            </div>
          )}
          <TextInput
            label={editing === "new" ? "Password" : "New password"}
            optional={editing !== "new"}
            type="password"
            name="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(v) => setForm({ ...form, password: v })}
            error={errs.password}
            hint={editing === "new" ? "At least 10 characters, with a letter and a number." : "Leave empty to keep the current password."}
          />
          <TextInput label="Repeat password" type="password" name="confirm" autoComplete="new-password" value={form.confirm} onChange={(v) => setForm({ ...form, confirm: v })} error={errs.confirm} />
          {editing !== "new" && (
            <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-slate-50 px-3.5 py-3 text-[13.5px] text-slate-700 sm:col-span-2">
              <input type="checkbox" role="switch" className="peer sr-only" checked={form.isActive} disabled={isSelf} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
              <span
                aria-hidden="true"
                className="relative h-6 w-11 flex-none rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-all peer-checked:bg-emerald-500 peer-checked:after:left-[22px] peer-focus-visible:ring-4 peer-focus-visible:ring-emerald-500/20 peer-disabled:opacity-50"
              />
              <span>
                <span className="font-semibold text-slate-900">Account active</span> — switch off to block sign-in without deleting the user (their bills stay).
              </span>
            </label>
          )}
          <button type="submit" hidden aria-hidden="true" />
        </form>
      </Modal>

      <ConfirmDialog
        open={!!removing}
        title="Delete this user?"
        busy={rmBusy}
        onClose={() => setRemoving(null)}
        onConfirm={() => void remove()}
        body={
          <>
            <strong>{removing?.name}</strong> (@{removing?.username}) will no longer be able to sign in. Bills they created are kept. To pause access instead, edit the user and untick
            “Account active”.
          </>
        }
      />
    </div>
  );
}
