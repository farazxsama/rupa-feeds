import { StoryExperience } from "@/components/sections/StoryExperience";
import { ProductOverview } from "@/components/sections/ProductOverview";
import { FinalCTA } from "@/components/sections/FinalCTA";
import { PreFooterSections } from "@/components/sections/PreFooterSections";
import { getDoc, getProducts } from "@/lib/content";

export const revalidate = 300;

/**
 * HOMEPAGE
 * The scroll story (Hero → Floating → Dive → Sinking → Polyculture → Brand)
 * lives inside <StoryExperience/>; everything after it is a normal section.
 * All copy comes from the CMS (admin → Home page / Products).
 */
export default async function HomePage() {
  const [home, products] = await Promise.all([getDoc("home"), getProducts()]);
  const storyProduct = products.find((p) => p.code === "floating") ?? null;
  return (
    <main id="main">
      <StoryExperience home={home} storyProduct={storyProduct} />
      <ProductOverview overview={home.overview} products={products} />
      <FinalCTA cta={home.finalCta} />
      <PreFooterSections />
    </main>
  );
}
