"use client";

import { useCallback, useEffect, useRef } from "react";
import type { FieldErrors } from "@/content/fields";

/** Warns before leaving the page with unsaved changes. */
export function useUnsavedGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);
}

/** Ctrl/Cmd + S runs `save`. */
export function useSaveShortcut(save: () => void, enabled: boolean) {
  const ref = useRef(save);
  ref.current = save;
  useEffect(() => {
    if (!enabled) return;
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        ref.current();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [enabled]);
}

/** Scrolls to and focuses the first field that has an error. */
export function useFocusFirstError() {
  return useCallback((errors: FieldErrors, root?: HTMLElement | null) => {
    const paths = Object.keys(errors);
    if (!paths.length) return;
    requestAnimationFrame(() => {
      const scope = root ?? document;
      for (const p of paths) {
        const el = scope.querySelector<HTMLElement>(`[data-field-path="${CSS.escape(p)}"]`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          const focusable = el.matches("input,textarea,select") ? el : el.querySelector<HTMLElement>("input,textarea,select,button");
          focusable?.focus({ preventScroll: true });
          return;
        }
      }
    });
  }, []);
}

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
