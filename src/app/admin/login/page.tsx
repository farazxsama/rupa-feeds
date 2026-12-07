import { Suspense } from "react";
import type { Metadata } from "next";
import dynamic from "next/dynamic";

export const metadata: Metadata = { title: "Sign in" };

const LoginForm = dynamic(() => import("@/components/admin/LoginForm"));

export default function LoginPage() {
  return (
    <main id="main" className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 font-sans">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
