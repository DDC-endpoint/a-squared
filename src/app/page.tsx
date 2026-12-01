import Hero from "@/components/hero/Hero";
import Brands from "@/components/brands/Brands";
import SelectedWork from "@/components/work/SelectedWork";
import Offer from "@/components/offer/Offer";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <main id="main">
        <Hero />
        <Brands />
        <SelectedWork />
        <Offer />
      </main>
      <Footer />
    </>
  );
}
