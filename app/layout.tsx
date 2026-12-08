import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quorum - one decision, every voice counted",
  description: "Walks a remote team through one big decision and produces a record everyone acknowledges.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0b0d11" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="bg-bg text-ink antialiased font-sans">{children}</body>
    </html>
  );
}
