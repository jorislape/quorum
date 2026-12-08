import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { GeistSerifRegular } from "geist/font/serif/regular";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quorum - where two company cultures will clash",
  description: "Find out early, with evidence, where two merging company cultures will clash.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#f4efe6" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable} ${GeistSerifRegular.variable}`}>
      <body className="bg-bg font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
