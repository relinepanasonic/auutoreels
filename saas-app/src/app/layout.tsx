import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Automation Cartoon Reels — Multi-Client Studio",
  description:
    "Closed-loop Research → Script → Cloud Render → Auto-Upload → Analytics SaaS for short-form animated Reels.",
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
