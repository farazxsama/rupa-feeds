import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Dashboard — Rupa Feeds admin", template: "%s — Rupa Feeds admin" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
