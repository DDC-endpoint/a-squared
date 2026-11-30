import Hero from "@/components/hero/Hero";
import SelectedWork from "@/components/work/SelectedWork";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <main id="main">
        <Hero />
        <SelectedWork />
      </main>
      <Footer />
    </>
  );
}
