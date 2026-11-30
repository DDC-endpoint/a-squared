import type { Metadata } from "next";
import StudioTimeline from "@/components/studio/StudioTimeline";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Studio",
  description: "Every asquared project in one edit: films, photography and design.",
};

export default function StudioPage() {
  return (
    <>
      <main id="main">
        <StudioTimeline />
      </main>
      <Footer />
    </>
  );
}
