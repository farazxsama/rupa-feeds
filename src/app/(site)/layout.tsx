import { Navbar } from "@/components/ui/Navbar";
import { Footer } from "@/components/sections/Footer";
import { FloatingContact } from "@/components/ui/FloatingContact";
import { getLayoutData } from "@/lib/content";

/** Shared chrome of every public page: header, footer and floating contact buttons. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { settings, products } = await getLayoutData();
  return (
    <>
      <Navbar settings={settings} productLinks={products} />
      {children}
      <Footer settings={settings} productLinks={products} />
      <FloatingContact floating={settings.floating} brand={settings.brand} />
    </>
  );
}
