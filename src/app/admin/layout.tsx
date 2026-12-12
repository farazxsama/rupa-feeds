import type { Metadata } from "next";
import { uiFont } from "@/components/dashboard/fonts";

export const metadata: Metadata = {
  title: { default: "Dashboard — Rupa Feeds admin", template: "%s — Rupa Feeds admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className={`${uiFont.variable} font-ui antialiased`}>{children}</div>;
}
