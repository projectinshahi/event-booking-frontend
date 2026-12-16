import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import BookingSection from "@/components/BookingSection";
import AboutSection from "@/components/AboutSection";
import Footer from "@/components/Footer";

export default function Page() {
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <div className="mx-auto max-w-[76rem] px-4 pb-10 pt-7 sm:px-8 md:pb-14 md:pt-12">
          <BookingSection />
        </div>
        <AboutSection />
      </main>
      <Footer />
    </>
  );
}
