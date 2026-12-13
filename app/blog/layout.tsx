import { Source_Serif_4 } from "next/font/google";
import Footer from "../components/Footer";

const serif = Source_Serif_4({ subsets: ["latin"], variable: "--font-body-serif", display: "swap" });

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={serif.variable}>
      <main id="main" className="pt-32 pb-24 px-5 sm:px-8">
        <div className="max-w-[700px] mx-auto">{children}</div>
      </main>
      <Footer />
    </div>
  );
}
