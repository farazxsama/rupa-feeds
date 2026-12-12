import type { Metadata } from "next";
import { seoMetadata } from "@/lib/seo";
import { GalleryGrid } from "@/components/sections/GalleryGrid";
import { getCollection, getDoc } from "@/lib/content";
import { PageBanner } from "@/components/ui/PageBanner";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getDoc("galleryPage");
  return seoMetadata(seo);
}

const wrap = "mx-auto max-w-site px-4 sm:px-6 lg:px-8";

export default async function GalleryPage() {
  const [{ hero }, images] = await Promise.all([getDoc("galleryPage"), getCollection("gallery")]);

  return (
      <main id="main" className="min-h-screen bg-mist">
        <PageBanner id="gallery-title" image={hero.image} eyebrow={hero.eyebrow} title={hero.title} body={hero.body} crumbs={[{ label: "Home", href: "/" }, { label: "Gallery" }]} />

        {/* 2. Image Gallery */}
        <section aria-label="Photo Gallery" className="py-12 sm:py-16 lg:py-20">
          <div className={wrap}>
            {images.length > 0 ? (
              <GalleryGrid images={images} />
            ) : (
              <p className="rounded-3xl border border-dashed border-ink/20 px-6 py-16 text-center text-ink/60">Photos will be added soon.</p>
            )}
          </div>
        </section>
      </main>
  );
}

