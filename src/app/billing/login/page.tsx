import type { Metadata } from "next";
import { BillingLoginScreen } from "@/components/billing/BillingLoginScreen";

export const metadata: Metadata = { title: "Sign in" };

export default function BillingLoginPage() {
  return <BillingLoginScreen />;
}
