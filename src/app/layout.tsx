import type { Metadata, Viewport } from "next";
import { Lora, Press_Start_2P, Roboto, Yuji_Boku } from "next/font/google";
import { ConfirmHost } from "@/components/ConfirmModal";
import "./globals.css";

// Blocky pixel face for the WABI-SABI title only.
const pixel = Press_Start_2P({ subsets: ["latin"], weight: "400", variable: "--font-press-start" });
// Book serif for the subtitle, tagline and pass names. Not preloaded: on phones it is only used below the fold.
const lora = Lora({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-lora", preload: false });
// UI face, matching the mockups.
const roboto = Roboto({ subsets: ["latin"], variable: "--font-roboto" });
// Brush face for the 侘寂 stamp in the booking confirmation only (the hero kanji are images), so never preloaded.
const yuji = Yuji_Boku({ weight: "400", preload: false, variable: "--font-yuji" });

const title = "Wabi-Sabi: A One-Day Experiential Learning Workshop | Sirus Art Cafe";
const description =
  "Embracing Imperfections. A full-day, theatre-based experiential learning workshop facilitated by M Noushad at Sirus Art Cafe, Calicut, on Thursday, December 24, 2026.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "website", locale: "en_IN" },
};

export const viewport: Viewport = {
  themeColor: "#F4EFE6",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${pixel.variable} ${lora.variable} ${roboto.variable} ${yuji.variable}`}
    >
      <body>
        {children}
        <ConfirmHost />
      </body>
    </html>
  );
}
