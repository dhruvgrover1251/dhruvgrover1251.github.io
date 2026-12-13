import Hero from "./components/Hero";
import Stats from "./components/Stats";
import Experience from "./components/Experience";
import Projects from "./components/Projects";
import Writing from "./components/Writing";
import Skills from "./components/Skills";
import About from "./components/About";
import Consulting from "./components/Consulting";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import { JsonLd, homeJsonLd } from "./lib/seo";

export default function Home() {
  return (
    <main id="main">
      <JsonLd data={homeJsonLd} />
      <Hero />
      <Stats />
      <Experience />
      <Projects />
      <Writing />
      <Skills />
      <About />
      <Consulting />
      <Contact />
      <Footer />
    </main>
  );
}
