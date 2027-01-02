import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Pabrik Sosmed — AI Social Media Studio",
  description:
    "Studio konten otomatis: Riset Berita & Ide Viral, Karakter Konsisten, Render Cloud 1080p, dan Auto-Publish.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/logo.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Pabrik Sosmed — AI Social Media Studio",
    description:
      "Studio konten otomatis untuk Instagram Reels, Feed, Carousel, dan AI Influencer.",
    images: [{ url: "/logo.png", width: 512, height: 512, alt: "Pabrik Sosmed Logo" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="min-h-screen bg-[#070B14] font-sans text-[13px] text-slate-200 antialiased">
        {children}
      </body>
    </html>
  );
}
