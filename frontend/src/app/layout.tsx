import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Providers } from "./providers";
import "./globals.css";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Foresight — Know what's next before everyone else does",
  description:
    "Foresight watches the internet in real time and catches what's about to blow up — usually 1 to 3 weeks before everyone else notices.",
  keywords: [
    "trend intelligence",
    "AI",
    "signal detection",
    "trend forecasting",
    "cultural analytics",
    "MiroFish",
  ],
  authors: [{ name: "Foresight" }],
  openGraph: {
    title: "Foresight — Know what's next",
    description:
      "A live signal detection console for trends. We watch what's happening across the internet and catch what's about to break out.",
    type: "website",
    locale: "en_US",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} dark`} suppressHydrationWarning>
      <body className="noise-overlay min-h-screen bg-[#050508] text-[#f8fafc] antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
