import type { Metadata } from "next";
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

const description =
  "ML Engineer building production-scale AI systems: LLM fine-tuning, voice-agent evaluation, agentic platforms and real-time NLP pipelines.";

export const metadata: Metadata = {
  title: "Dhruv Grover | ML Engineer",
  description,
  openGraph: {
    title: "Dhruv Grover | ML Engineer",
    description,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Dhruv Grover | ML Engineer",
    description,
  },
};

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
