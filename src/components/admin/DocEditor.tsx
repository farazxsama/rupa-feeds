"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, RotateCcw, Save } from "lucide-react";
import { DOCS } from "@/content/registry";
import type { DocKey } from "@/content/types";
import type { FieldErrors } from "@/content/fields";
import { AdminApiError, api, errorMessage } from "./api";
import { useToast } from "./Toast";
import { Badge, Button, Card, ConfirmDialog, FormSkeleton, Notice, PageHeader, formatDate } from "./ui";
import { FieldGrid } from "./fields/FieldInput";
import { same, useFocusFirstError, useSaveShortcut, useUnsavedGuard } from "./useFormState";

type Loaded = { data: Record<string, unknown>; source: "database" | "default"; updatedAt: string | null; updatedBy: string | null };

/** Editor for one page document (Home, About, Contact, Site settings, …). */
export default function DocEditor({ docKey }: { docKey: DocKey }) {
  const def = DOCS[docKey];
  const toast = useToast();
  const focusFirstError = useFocusFirstError();
  const formRef = useRef<HTMLDivElement>(null);

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [value, setValue] = useState<Record<string, unknown> | null>(null);
  const [loadError, setLoadError] = useState<AdminApiError | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const d = await api<Loaded>(`/api/admin/content/${docKey}`);
      setLoaded(d);
      setValue(d.data);
    } catch (e) {
      const err = e instanceof AdminApiError ? e : new AdminApiError(0, "UNKNOWN", errorMessage(e));
      setLoadError(err);
      // Still show the built-in content so the form can be explored.
      const fallback = def.defaults as unknown as Record<string, unknown>;
      setLoaded({ data: fallback, source: "default", updatedAt: null, updatedBy: null });
      setValue(fallback);
    }
  }, [docKey, def.defaults]);

  useEffect(() => {
    void load();
  }, [load]);

  const readOnly = !!loadError;
  const dirty = !!loaded && !!value && !same(loaded.data, value);
  useUnsavedGuard(dirty);

  const save = useCallback(async () => {
    if (!value || saving || readOnly) return;
    setSaving(true);
    setErrors({});
    try {
      const d = await api<Loaded>(`/api/admin/content/${docKey}`, { method: "PUT", body: { data: value } });
      setLoaded(d);
      setValue(d.data);
      toast.success(`${def.label} saved`, "Changes are live on the website.");
    } catch (e) {
      if (e instanceof AdminApiError && Object.keys(e.fields).length) {
        setErrors(e.fields);
        focusFirstError(e.fields, formRef.current);
      }
      toast.error("Not saved", errorMessage(e));
    } finally {
      setSaving(false);
    }
  }, [value, saving, readOnly, docKey, def.label, toast, focusFirstError]);

  useSaveShortcut(save, dirty && !readOnly);

  const reset = async () => {
    setResetting(true);
    try {
      const d = await api<Loaded>(`/api/admin/content/${docKey}`, { method: "DELETE" });
      setLoaded(d);
      setValue(d.data);
      setErrors({});
      toast.success("Restored the default content");
      setConfirmReset(false);
    } catch (e) {
      toast.error("Couldn't reset", errorMessage(e));
    } finally {
      setResetting(false);
    }
  };

  if (!loaded || !value) return <FormSkeleton />;

  const viewPath = def.key === "billing" ? "/billing/sales" : def.paths[0] === "*" ? "/" : (def.paths[0] ?? "/").replace("/[slug]", "");
  const sections = def.fields.filter((f) => f.type === "group" || f.type === "repeater");
  const errorCount = Object.keys(errors).length;

  return (
    <div>
      <PageHeader
        eyebrow={docKey === "settings" ? "Manage" : "Pages"}
        title={def.label}
        description={def.description}
        info="Edit the fields below and press Save. Changes appear on the website within a few seconds. “Reset to default” brings back the original starter content."
        actions={
          <>
            <a href={viewPath} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">
              {def.key === "billing" ? "Open bills" : "View page"} <ExternalLink size={14} aria-hidden="true" />
            </a>
            {loaded.source === "database" && !readOnly && (
              <Button variant="secondary" icon={<RotateCcw size={16} />} onClick={() => setConfirmReset(true)}>
                Reset to default
              </Button>
            )}
          </>
        }
      />

      <div className="mb-5 space-y-3">
        {loadError && (
          <Notice tone={loadError.status === 503 ? "warning" : "error"} title="Editing is unavailable" action={<Button variant="secondary" size="sm" onClick={() => void load()}>Retry</Button>}>
            {loadError.message} The form below shows the built-in content the website is currently using.
          </Notice>
        )}
        {!loadError && loaded.source === "default" && (
          <Notice tone="info" title="Showing built-in content">
            This page has not been edited yet. Saving stores your version in the database and it replaces the built-in text on the website.
          </Notice>
        )}
        {errorCount > 0 && (
          <Notice tone="error" title={errorCount === 1 ? "1 field needs attention" : `${errorCount} fields need attention`}>
            <ul className="list-inside list-disc">
              {Object.entries(errors)
                .slice(0, 6)
                .map(([path, msg]) => (
                  <li key={path}>
                    <button type="button" className="underline-offset-2 hover:underline" onClick={() => focusFirstError({ [path]: msg }, formRef.current)}>
                      {msg}
                    </button>
                  </li>
                ))}
            </ul>
          </Notice>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_14rem]">
        <Card className="p-5 sm:p-6">
          <div ref={formRef}>
            <fieldset disabled={readOnly} className="min-w-0 disabled:opacity-80">
              <FieldGrid fields={def.fields} value={value} onChange={setValue} path="" errors={errors} />
            </fieldset>
          </div>
        </Card>

        {sections.length > 2 && (
          <nav aria-label="Sections" className="hidden xl:block">
            <div className="sticky top-24 rounded-2xl border border-slate-200 bg-white p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">On this page</p>
              <ul className="space-y-0.5">
                {sections.map((f) => (
                  <li key={f.key}>
                    <button
                      type="button"
                      onClick={() => formRef.current?.querySelector(`[data-field-path="${f.key}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                      className="block w-full truncate rounded-md px-2 py-1.5 text-left text-sm text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    >
                      {f.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        )}
      </div>

      {/* sticky save bar */}
      <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500">
            {dirty ? (
              <Badge tone="amber">Unsaved changes</Badge>
            ) : loaded.updatedAt ? (
              <>
                Last saved {formatDate(loaded.updatedAt)}
                {loaded.updatedBy ? ` by ${loaded.updatedBy}` : ""}
              </>
            ) : (
              "Using built-in content"
            )}
          </p>
          <div className="flex gap-2">
            {dirty && (
              <Button
                variant="ghost"
                onClick={() => {
                  setValue(loaded.data);
                  setErrors({});
                }}
              >
                Discard
              </Button>
            )}
            <Button icon={<Save size={16} />} loading={saving} disabled={!dirty || readOnly} onClick={() => void save()} title="Save (Ctrl+S)">
              {saving ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset to the built-in content?"
        body={`Your saved version of “${def.label}” will be deleted and the website will show the original built-in content again. This can't be undone.`}
        confirmLabel="Reset"
        busy={resetting}
        onConfirm={() => void reset()}
        onClose={() => setConfirmReset(false)}
      />
    </div>
  );
}
