import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Automation Cartoon Reels — Multi-Client Studio",
  description:
    "Closed-loop Research → Script → Cloud Render → Auto-Upload → Analytics SaaS for short-form animated Reels.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/logo.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/logo.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: "Automation Cartoon Reels — Multi-Client Studio",
    description:
      "Closed-loop AI cartoon video factory for Instagram Reels, YouTube Shorts, and TikTok.",
    images: [{ url: "/logo.png", width: 512, height: 512, alt: "Automation Cartoon Reels Logo" }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
