import type { Metadata } from "next";
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";
import PageCurtain from "@/components/PageCurtain";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-display-face", subsets: ["latin"] });
const body = DM_Sans({ variable: "--font-body", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "WhatShouldIWear — Outfit sesuai cuaca & acara",
  description: "Ketik kotamu, pilih acaramu, dan dapatkan saran outfit yang pas dengan cuaca hari ini.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${display.variable} ${body.variable} antialiased`}>
      <body>
        {/* aset outfit pembuka dimuat lebih dulu supaya intro tidak menunggu */}
        <link rel="preload" as="image" href="/bg/kemarau.webp" />
        <link rel="preload" as="image" href="/outfits/cewek-kemarau-santai.webp" />
        <link rel="preload" as="image" href="/outfits/cewek-kemarau-santai-depth.png" />
        <noscript>
          <style>{".intro-card,.intro-nav,.intro-item,.intro-split{visibility:visible}"}</style>
        </noscript>
        {children}
        <PageCurtain />
      </body>
    </html>
  );
}
