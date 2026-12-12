"use client";

/**
 * Client for the admin JSON API. Every call either resolves with `data` or
 * throws an `AdminApiError` whose `message` is ready to show to the user and
 * whose `fields` map field paths to inline errors.
 */

export class AdminApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields: Record<string, string> = {}
  ) {
    super(message);
  }
}

const FALLBACK: Record<number, string> = {
  400: "The request was not accepted. Check the form and try again.",
  401: "Your session has expired. Please sign in again.",
  403: "You don't have permission to do that.",
  404: "Not found. It may have been deleted.",
  409: "This conflicts with existing data.",
  413: "The file is too large.",
  422: "Please fix the highlighted fields.",
  429: "Too many requests. Please wait a moment and try again.",
  500: "Something went wrong on the server. Please try again.",
  503: "The database is not available right now.",
};

export async function api<T>(url: string, init: Omit<RequestInit, "body"> & { body?: unknown; form?: FormData } = {}): Promise<T> {
  const { body, form, headers, ...rest } = init;
  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      credentials: "same-origin",
      cache: "no-store",
      headers: form ? headers : { "Content-Type": "application/json", ...headers },
      body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
    });
  } catch {
    throw new AdminApiError(0, "NETWORK", "Can't reach the server. Check your internet connection and try again.");
  }

  const json = (await res.json().catch(() => null)) as
    | { ok: true; data: T }
    | { ok: false; error: { code: string; message: string; fields?: Record<string, string> } }
    | null;

  if (res.ok && json && json.ok) return json.data;

  const err = json && !json.ok ? json.error : null;
  if (res.status === 401 && typeof window !== "undefined" && !url.includes("/auth/")) {
    const path = window.location.pathname;
    const login = path.startsWith("/billing") ? "/billing/login" : "/admin/login";
    window.location.assign(`${login}?from=${encodeURIComponent(path)}&expired=1`);
  }
  throw new AdminApiError(res.status, err?.code ?? "HTTP_" + res.status, err?.message || FALLBACK[res.status] || `Request failed (${res.status}).`, err?.fields ?? {});
}

export const errorMessage = (e: unknown) => (e instanceof Error && e.message ? e.message : "Something went wrong. Please try again.");
