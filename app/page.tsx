import Hero from "./components/Hero";
import Stats from "./components/Stats";
import Experience from "./components/Experience";
import Projects from "./components/Projects";
import Skills from "./components/Skills";
import About from "./components/About";
import Consulting from "./components/Consulting";
import Contact from "./components/Contact";
import Footer from "./components/Footer";

export default function Home() {
  return (
    <main id="main">
      <Hero />
      <Stats />
      <Experience />
      <Projects />
      <Skills />
      <About />
      <Consulting />
      <Contact />
      <Footer />
    </main>
  );
}
