import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import BookingSection from "@/components/BookingSection";
import AboutSection from "@/components/AboutSection";
import Footer from "@/components/Footer";
import { API_URL, type Pass } from "@/lib/api";

/** Fresh on every request, so an edit on the admin Pass Tiers page shows on the next page load. null if the API is down. */
async function loadPasses(): Promise<Pass[] | null> {
  const res = await fetch(`${API_URL}/api/passes`, { cache: "no-store" }).catch(() => null);
  if (!res?.ok) return null;
  return ((await res.json()) as { passes: Pass[] }).passes;
}

export default async function Page() {
  const passes = await loadPasses();
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        <div className="mx-auto max-w-[76rem] px-4 pb-10 pt-7 sm:px-8 md:pb-14 md:pt-12">
          <BookingSection passes={passes} />
        </div>
        <AboutSection />
      </main>
      <Footer />
    </>
  );
}
