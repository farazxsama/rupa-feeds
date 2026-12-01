import { Navbar } from "@/components/ui/Navbar";
import { StoryExperience } from "@/components/sections/StoryExperience";
import { ProductOverview } from "@/components/sections/ProductOverview";
// import { WhyRupa } from "@/components/sections/WhyRupa";
import { FinalCTA } from "@/components/sections/FinalCTA";
import { Footer } from "@/components/sections/Footer";
import { PreFooterSections } from "@/components/sections/PreFooterSections";

/**
 * HOMEPAGE
 * The 3D storytelling (Hero → Floating → Dive → Sinking → Polyculture → Brand)
 * lives entirely inside <StoryExperience/>. Everything after it is a normal,
 * lightweight page section — the pattern every other page will follow.
 * adding comment to push code
 */
export default function HomePage() {
  return (
    <>
      <Navbar />
      <main id="main" className="">
        <StoryExperience />
        <ProductOverview />
        {/* <WhyRupa /> */}
        <FinalCTA />
        <PreFooterSections />
      </main>
      <Footer />
    </>
  );
}
