import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import BookingSection from "@/components/BookingSection";
import AboutSection from "@/components/AboutSection";
import Footer from "@/components/Footer";
import { API_URL, type FoodItem, type Pass } from "@/lib/api";

/** Fresh on every request, so admin edits show on the next page load (and live after that). null if the API is down. */
async function load<T>(path: string): Promise<T | null> {
  const res = await fetch(`${API_URL}/api${path}`, { cache: "no-store" }).catch(() => null);
  return res?.ok ? ((await res.json()) as T) : null;
}

export default async function Page() {
  const [passes, food] = await Promise.all([load<{ passes: Pass[] }>("/passes"), load<{ food: FoodItem[] }>("/food")]);
  return (
    <>
      <Navbar />
      <main>
        <HeroSection />
        {/* Warm cream band. Its colour is also the ticket's perforation notches (BookingSection). */}
        <div className="bg-[#F7F3EC]">
          <div className="mx-auto max-w-6xl px-4 py-12">
            <BookingSection passes={passes?.passes ?? null} food={food?.food ?? []} />
          </div>
        </div>
        <AboutSection />
      </main>
      <Footer />
    </>
  );
}
