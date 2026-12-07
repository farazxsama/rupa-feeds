"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { AdminApiError, api, errorMessage } from "./api";
import { Notice, inputCls } from "./ui";

type Status = {
  db: { state: "ready" } | { state: "not-configured" | "error"; message: string };
  authConfigured: boolean;
  needsSetup: boolean;
};

/** Sign-in, or — on a fresh database — creation of the first admin account. */
export default function LoginForm() {
  const params = useSearchParams();
  const [status, setStatus] = useState<Status | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [v, setV] = useState({ username: "", password: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<Status>("/api/admin/auth/status")
      .then(setStatus)
      .catch((e) => setStatusError(errorMessage(e)));
  }, []);

  const setup = status?.needsSetup ?? false;
  const blocked = !!status && (status.db.state !== "ready" || !status.authConfigured);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const local: Record<string, string> = {};
    if (!v.username.trim()) local.username = "Enter your username.";
    if (!v.password) local.password = "Enter your password.";
    if (setup && v.password !== v.confirm) local.confirm = "The passwords don't match.";
    setErrors(local);
    setMessage(null);
    if (Object.keys(local).length) return;

    setBusy(true);
    try {
      await api(setup ? "/api/admin/auth/setup" : "/api/admin/auth/login", { method: "POST", body: v });
      const from = params.get("from");
      window.location.assign(from && from.startsWith("/admin") && !from.startsWith("//") ? from : "/admin");
    } catch (err) {
      if (err instanceof AdminApiError) setErrors(err.fields);
      setMessage(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <div className="w-full max-w-md">
      <div className="mb-8 flex flex-col items-center text-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/img/rupa-logo.png" alt="" className="h-16 w-auto" />
        <h1 className="mt-4 font-display text-2xl font-semibold text-slate-900">{setup ? "Create the first admin" : "Sign in to the dashboard"}</h1>
        <p className="mt-1 text-sm text-slate-600">{setup ? "No admin account exists yet. Choose the username and password you will use." : "Rupa Feeds website content manager"}</p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="space-y-3">
          {params.get("expired") && !message && <Notice tone="info" title="Your session has ended">Please sign in again to continue.</Notice>}
          {statusError && <Notice tone="error" title="Can't reach the server">{statusError}</Notice>}
          {status && !status.authConfigured && (
            <Notice tone="error" title="Sign-in is not configured">
              Set <code>JWT_SECRET</code> (at least 32 random characters) in the server environment, then restart the app.
            </Notice>
          )}
          {status && status.db.state !== "ready" && (
            <Notice tone="warning" title={status.db.state === "not-configured" ? "Database not connected" : "Database problem"}>
              {status.db.message}
            </Notice>
          )}
          {message && <Notice tone="error" title={message} />}
        </div>

        <form onSubmit={submit} noValidate className="mt-5 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-800">Username</span>
            <input
              name="username"
              autoComplete="username"
              autoFocus
              value={v.username}
              onChange={(e) => setV({ ...v, username: e.target.value })}
              aria-invalid={errors.username ? true : undefined}
              className={inputCls(!!errors.username)}
              disabled={blocked}
            />
            {errors.username && <span className="mt-1.5 block text-sm font-medium text-red-600">{errors.username}</span>}
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-slate-800">Password</span>
            <span className="relative block">
              <input
                name="password"
                type={show ? "text" : "password"}
                autoComplete={setup ? "new-password" : "current-password"}
                value={v.password}
                onChange={(e) => setV({ ...v, password: e.target.value })}
                aria-invalid={errors.password ? true : undefined}
                className={`${inputCls(!!errors.password)} pr-10`}
                disabled={blocked}
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                aria-label={show ? "Hide password" : "Show password"}
              >
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
            {errors.password && <span className="mt-1.5 block text-sm font-medium text-red-600">{errors.password}</span>}
          </label>
          {setup && (
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-800">Repeat password</span>
              <input
                name="confirm"
                type={show ? "text" : "password"}
                autoComplete="new-password"
                value={v.confirm}
                onChange={(e) => setV({ ...v, confirm: e.target.value })}
                aria-invalid={errors.confirm ? true : undefined}
                className={inputCls(!!errors.confirm)}
              />
              {errors.confirm && <span className="mt-1.5 block text-sm font-medium text-red-600">{errors.confirm}</span>}
              <span className="mt-1.5 block text-xs text-slate-500">At least 10 characters, with at least one letter and one number.</span>
            </label>
          )}
          <button
            type="submit"
            disabled={busy || blocked || !status}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-pond-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pond-800 disabled:cursor-not-allowed disabled:bg-pond-700/50"
          >
            {busy || !status ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Lock size={16} aria-hidden="true" />}
            {setup ? "Create admin and sign in" : "Sign in"}
          </button>
        </form>
      </div>
      <p className="mt-6 text-center text-xs text-slate-500">
        <a href="/" className="hover:text-slate-800 hover:underline">
          ← Back to the website
        </a>
      </p>
    </div>
  );
}
