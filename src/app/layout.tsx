import type { Metadata } from "next";
import { Suspense } from "react";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import {
  Instrument_Serif,
  Plus_Jakarta_Sans,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { EraProvider } from "@/context/EraContext";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { AnalyticsTracker } from "@/components/analytics/AnalyticsTracker";
import { getAppOrigin } from "@/lib/env";

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getAppOrigin()),
  title: {
    default: "ERA — Meet Every Version of Yourself",
    template: "%s — ERA",
  },
  description:
    "Discover the versions of yourself you haven't met yet. Upload one photo to become a movie star, a Vogue cover, your 90s self, or a Bollywood hero—and challenge your friends.",
  openGraph: {
    type: "website",
    title: "ERA — Meet Every Version of Yourself",
    description:
      "One photo. Endless versions of you. Create yours and challenge your friends.",
    siteName: "ERA",
  },
  twitter: {
    card: "summary_large_image",
    title: "ERA — Meet Every Version of Yourself",
    description: "One photo. Endless versions of you. Create yours and challenge your friends.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${instrumentSerif.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#0b0b0d] text-[#f6f4ef]">
        <EraProvider>
          <Suspense fallback={null}>
            <AnalyticsTracker />
            <Navbar />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Footer />
        </EraProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
