import type { Metadata, Viewport } from "next";
import { Caveat, DM_Sans } from "next/font/google";
import "./globals.css";

// Self-hosted at build time by next/font, so visitors' browsers never contact Google.
const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", display: "swap" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", display: "swap" });

export const metadata: Metadata = {
  title: { default: "once here", template: "%s · once here" },
  description: "Four years. Thousands of moments. We were once here.",
  // Proves to Google (Search Console) that we own this domain, which the OAuth
  // consent screen requires. Value comes from Search Console's "HTML tag" method.
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};

export const viewport: Viewport = {
  themeColor: "#fafaf8",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dmSans.variable} ${caveat.variable}`}>
      <body>{children}</body>
    </html>
  );
}
