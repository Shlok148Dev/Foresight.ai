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
  title: "Foresight — See Trends Before They Break Out",
  description:
    "AI-powered trend intelligence platform. Detect emerging trends from 50+ platforms using multi-agent simulation. Get ahead of the curve.",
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
    title: "Foresight — See Trends Before They Break Out",
    description:
      "AI-powered trend intelligence platform with multi-agent simulation.",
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
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <body className="grain grid-bg min-h-screen bg-[#050508] text-[#f8fafc] antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
