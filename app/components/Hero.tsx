"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { ArrowDown, FileText, Github, Linkedin, Mail } from "lucide-react";
import { EMAIL, GITHUB_URL, LINKEDIN_URL, RESUME_URL } from "../lib/site";

const socials = [
  { icon: Github, href: GITHUB_URL, label: "GitHub" },
  { icon: Linkedin, href: LINKEDIN_URL, label: "LinkedIn" },
  { icon: Mail, href: `mailto:${EMAIL}`, label: "Email" },
];

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const arrowOpacity = useTransform(scrollYProgress, [0, 0.1], [1, 0]);

  return (
    <section ref={ref} id="home" className="relative min-h-screen flex items-center justify-center pt-24 pb-16">
      <motion.div style={{ y }} className="text-center px-4 max-w-5xl mx-auto">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.2 }}
          className="inline-flex items-center gap-2 px-4 py-1.5 mb-10 rounded-full border border-premium-200/60 bg-white/50 backdrop-blur-sm text-premium-600 text-xs font-medium tracking-widest uppercase shadow-sm"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute h-full w-full rounded-full bg-accent opacity-60" />
            <span className="relative rounded-full h-2 w-2 bg-accent" />
          </span>
          Open to opportunities
        </motion.div>

        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }}
          className="text-2xl sm:text-3xl font-serif text-premium-600 mb-3"
        >Hi, I&apos;m</motion.p>
        <div className="overflow-hidden mb-8">
          <motion.h1 initial={{ y: 80 }} animate={{ y: 0 }} transition={{ duration: 0.8, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="text-6xl sm:text-7xl lg:text-8xl font-serif font-semibold tracking-tight leading-[1] accent-gradient-text pb-2"
          >Dhruv Grover</motion.h1>
        </div>

        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.6 }}
          className="text-xl sm:text-2xl text-premium-800 mb-6 tracking-wide flex flex-wrap items-center justify-center gap-x-3 gap-y-1"
        >
          <span><span className="sm:hidden">ML Engineer</span><span className="hidden sm:inline">Machine Learning Engineer</span> @ Prodigal</span>
          <span className="text-premium-300" aria-hidden>|</span>
          <span>IIT Roorkee</span>
        </motion.p>

        <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.7 }}
          className="text-premium-600 max-w-2xl mx-auto mb-12 leading-relaxed text-lg"
        >
          I build production AI systems: fine-tuned LLMs served at 100+ RPS, simulation-based evaluation for voice agents,
          and real-time NLP pipelines processing 200K+ calls a day.
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.9 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-14"
        >
          <a href="#experience" className="premium-button flex items-center justify-center gap-2 w-full sm:w-auto">
            View My Work <span aria-hidden>&rarr;</span>
          </a>
          <a href={RESUME_URL} target="_blank" rel="noopener noreferrer"
            className="premium-button-outline flex items-center justify-center gap-2 w-full sm:w-auto"
          >
            <FileText size={16} strokeWidth={1.75} /> Download Resume
          </a>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6, delay: 1.1 }} className="flex justify-center gap-5">
          {socials.map(({ icon: Icon, href, label }) => (
            <a key={href} href={href} aria-label={label}
              target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer"
              className="p-3.5 rounded-full bg-white shadow-md border border-premium-200/80 text-premium-800 hover:bg-accent/10 hover:text-accent hover:border-accent/40 hover:shadow-lg hover:-translate-y-1 transition-all duration-300"
            ><Icon size={20} strokeWidth={1.75} /></a>
          ))}
        </motion.div>
      </motion.div>

      <motion.div style={{ opacity: arrowOpacity }} className="absolute bottom-8 left-1/2 -translate-x-1/2" aria-hidden>
        <motion.div animate={{ y: [0, 8, 0] }} transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}>
          <ArrowDown size={18} className="text-premium-400" strokeWidth={1.5} />
        </motion.div>
      </motion.div>
    </section>
  );
}
