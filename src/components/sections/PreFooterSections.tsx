import { getCollection, getDoc } from "@/lib/content";
import { Certifications } from "./Certifications";
import { YouTubeVideos } from "./YouTubeVideos";
import { Testimonials } from "./Testimonials";

/**
 * The closing bands shown at the end of every page (except Gallery), directly
 * above the footer: Certifications → YouTube videos → Customer reviews.
 * Each can be hidden in admin → Shared sections. Render it once, as the last
 * child of <main>. `background` should match the page's own background.
 */
export async function PreFooterSections({ background = "bg-mist" }: { background?: string }) {
  const [sections, certifications, videos, testimonials] = await Promise.all([
    getDoc("sections"),
    getCollection("certifications"),
    getCollection("videos"),
    getCollection("testimonials"),
  ]);
  return (
    <div className={background}>
      {sections.certifications.show && <Certifications heading={sections.certifications} items={certifications} />}
      {sections.videos.show && <YouTubeVideos heading={sections.videos} videos={videos} />}
      {sections.testimonials.show && <Testimonials heading={sections.testimonials} items={testimonials} />}
    </div>
  );
}
