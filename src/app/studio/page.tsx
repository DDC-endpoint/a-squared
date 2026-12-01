import type { Metadata } from "next";
import StudioTimeline from "@/components/studio/StudioTimeline";

export const metadata: Metadata = {
  title: "Studio",
  description: "Every asquared project in one edit: films, photography and design.",
};

// Studio fills the screen and never scrolls, so it has no footer.
export default function StudioPage() {
  return (
    <main id="main">
      <StudioTimeline />
    </main>
  );
}
