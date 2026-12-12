import type { Metadata } from "next";
import { LoginScreen } from "@/components/dashboard/LoginScreen";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return <LoginScreen variant="admin" />;
}
