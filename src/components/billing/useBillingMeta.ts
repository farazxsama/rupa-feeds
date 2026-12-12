"use client";

import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/components/admin/api";
import type { BillingMeta } from "@/lib/billing/shared";

let cache: { at: number; promise: Promise<BillingMeta> } | null = null;

/** Branches, feed names, today's date and the signed-in user — cached for a minute across screens. */
export function useBillingMeta() {
  const [meta, setMeta] = useState<BillingMeta | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback((force = false) => {
    if (force || !cache || Date.now() - cache.at > 60_000) cache = { at: Date.now(), promise: api<BillingMeta>("/api/billing/meta") };
    const p = cache.promise;
    setError(null);
    p.then(setMeta).catch((e) => {
      cache = null;
      setError(errorMessage(e));
    });
  }, []);

  useEffect(() => load(), [load]);
  return { meta, error, reload: () => load(true) };
}

/** Lets other screens drop the cached feed list (e.g. after a bill adds a new feed name). */
export const invalidateBillingMeta = () => {
  cache = null;
};
