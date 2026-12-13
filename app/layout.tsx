import type { Metadata, Viewport } from "next";
import { AUTHOR, SITE_META_DESCRIPTION as SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "./lib/site";
import { Outfit, Playfair_Display } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";
import Providers from "./components/Providers";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Dhruv Grover | Machine Learning Engineer", template: "%s | Dhruv Grover" },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: AUTHOR.name, url: SITE_URL }],
  creator: AUTHOR.name,
  alternates: {
    canonical: "/",
    types: { "application/rss+xml": [{ url: "/feed.xml", title: "Dhruv Grover's blog" }] },
  },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  verification: { google: "VDzHbvlFrOXpwgRSUXlqbI7o0e7oCjpctqL6P-Dc33E" },
  openGraph: { type: "website", url: "/", siteName: SITE_NAME, title: "Dhruv Grover | Machine Learning Engineer", description: SITE_DESCRIPTION, locale: "en_US", images: [{ url: "/og.png", width: 1200, height: 630, alt: "Dhruv Grover, Machine Learning Engineer" }] },
  twitter: { card: "summary_large_image", title: "Dhruv Grover | Machine Learning Engineer", description: SITE_DESCRIPTION, images: ["/og.png"] },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fafafa" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth">
      <body className={`${outfit.variable} ${playfair.variable} font-sans bg-premium-50 text-premium-900 antialiased selection:bg-accent selection:text-white`}>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-full focus:bg-premium-900 focus:text-white">
          Skip to content
        </a>
        <Providers>
          <Navbar />
          {children}
        </Providers>
      </body>
    </html>
  );
}
