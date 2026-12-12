"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { COLLECTIONS, PRODUCT_TABS } from "@/content/registry";
import type { CollectionName } from "@/content/types";
import { emptyObject, type FieldErrors } from "@/content/fields";
import { AdminApiError, api, errorMessage } from "./api";
import { useToast } from "./Toast";
import { Badge, Button, Modal, Notice } from "./ui";
import { FieldGrid } from "./fields/FieldInput";
import { same, useFocusFirstError, useSaveShortcut } from "./useFormState";

export type EditTarget = { id: number | null; data: Record<string, unknown> | null; isActive: boolean };

/**
 * Create / edit one collection entry in a modal. Lazy-loaded by
 * CollectionManager the first time someone opens it. Products get tabs.
 */
export default function ItemEditor({ name, target, onClose, onSaved }: { name: CollectionName; target: EditTarget; onClose: () => void; onSaved: () => void }) {
  const def = COLLECTIONS[name];
  const toast = useToast();
  const focusFirstError = useFocusFirstError();
  const bodyRef = useRef<HTMLDivElement>(null);
  const initial = useMemo(() => target.data ?? emptyObject(def.fields), [target.data, def.fields]);
  const [value, setValue] = useState<Record<string, unknown>>(initial);
  const [isActive, setIsActive] = useState(target.isActive);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmClose, setConfirmClose] = useState(false);

  const tabs = name === "products" ? PRODUCT_TABS : null;
  const [tab, setTab] = useState(0);
  const dirty = !same(initial, value) || isActive !== target.isActive;
  const isNew = target.id === null;

  const tabOf = (path: string) => tabs?.findIndex((t) => t.keys.includes(path.split(".")[0])) ?? -1;

  const save = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    setErrors({});
    setFormError(null);
    try {
      if (isNew) await api(`/api/admin/collections/${name}`, { method: "POST", body: { data: value, isActive } });
      else await api(`/api/admin/collections/${name}/${target.id}`, { method: "PUT", body: { data: value, isActive } });
      toast.success(isNew ? `${cap(def.singular)} added` : `${cap(def.singular)} saved`, "Changes are live on the website.");
      onSaved();
    } catch (e) {
      if (e instanceof AdminApiError && Object.keys(e.fields).length) {
        setErrors(e.fields);
        if (tabs) {
          const t = tabOf(Object.keys(e.fields)[0]);
          if (t >= 0) setTab(t);
        }
        focusFirstError(e.fields, bodyRef.current);
      }
      setFormError(errorMessage(e));
    } finally {
      setSaving(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saving, isNew, name, value, isActive, target.id, def.singular, toast, onSaved, focusFirstError]);

  useSaveShortcut(save, true);

  const fields = tabs ? def.fields.filter((f) => tabs[tab].keys.includes(f.key)) : def.fields;
  const tabErrors = (i: number) => Object.keys(errors).filter((p) => tabOf(p) === i).length;
  const title = String(value[def.titleKey] ?? "").trim();

  return (
    <>
      <Modal
        open
        size="xl"
        onClose={() => (dirty ? setConfirmClose(true) : onClose())}
        title={isNew ? `Add ${def.singular}` : `Edit ${def.singular}${title ? `: ${title}` : ""}`}
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-3 text-[13.5px] font-medium text-slate-700">
              <input type="checkbox" role="switch" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="peer sr-only" />
              <span
                aria-hidden="true"
                className="relative h-6 w-11 flex-none rounded-full bg-slate-300 transition-colors after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-all peer-checked:bg-emerald-500 peer-checked:after:left-[22px] peer-focus-visible:ring-4 peer-focus-visible:ring-emerald-500/20"
              />
              Visible on the website
              {isActive ? <Badge tone="green">Live</Badge> : <Badge tone="amber">Hidden</Badge>}
            </label>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => (dirty ? setConfirmClose(true) : onClose())} disabled={saving}>
                Cancel
              </Button>
              <Button loading={saving} onClick={() => void save()} disabled={!dirty && !isNew}>
                {isNew ? `Add ${def.singular}` : "Save changes"}
              </Button>
            </div>
          </div>
        }
      >
        <div ref={bodyRef} className="space-y-5">
          {formError && <Notice tone="error" title="Not saved">{formError}</Notice>}
          {tabs && (
            <div role="tablist" aria-label="Sections" className="-mx-1 flex gap-1 overflow-x-auto border-b border-slate-200 pb-px">
              {tabs.map((t, i) => (
                <button
                  key={t.label}
                  type="button"
                  role="tab"
                  aria-selected={tab === i}
                  onClick={() => setTab(i)}
                  className={`relative whitespace-nowrap rounded-t-lg px-3 py-2 text-sm font-semibold ${tab === i ? "text-dash-700 after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:bg-dash-700" : "text-slate-500 hover:text-slate-800"}`}
                >
                  {t.label}
                  {tabErrors(i) > 0 && <span className="ml-1.5 rounded-full bg-red-100 px-1.5 text-xs text-red-700">{tabErrors(i)}</span>}
                </button>
              ))}
            </div>
          )}
          <FieldGrid fields={fields} value={value} onChange={setValue} path="" errors={errors} />
        </div>
      </Modal>
      {confirmClose && (
        <Modal
          open
          onClose={() => setConfirmClose(false)}
          title="Discard your changes?"
          footer={
            <>
              <Button variant="secondary" onClick={() => setConfirmClose(false)}>
                Keep editing
              </Button>
              <Button variant="danger" onClick={onClose}>
                Discard
              </Button>
            </>
          }
        >
          <p className="text-sm text-slate-700">You have unsaved changes. If you close now they will be lost.</p>
        </Modal>
      )}
    </>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
