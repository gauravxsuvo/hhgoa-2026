import BackgroundArt from "@/components/BackgroundArt";
import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import HowItWorks from "@/components/HowItWorks";
import Studio from "@/components/Studio";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <div className="relative flex min-h-full flex-1 flex-col">
      <BackgroundArt />
      <Nav />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <Studio />
      </main>
      <Footer />
    </div>
  );
}
