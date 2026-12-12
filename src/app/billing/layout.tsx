import type { Metadata } from "next";
import { uiFont } from "@/components/dashboard/fonts";

export const metadata: Metadata = {
  title: { default: "Billing — Rupa Feeds", template: "%s — Rupa Feeds billing" },
  robots: { index: false, follow: false },
};

export default function BillingRootLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${uiFont.variable} theme-billing font-ui antialiased`}>{children}</div>;
}
