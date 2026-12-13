"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X, FileText } from "lucide-react";
import { NAV_SECTIONS, RESUME_URL } from "../lib/site";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 50);
      let current = "";
      for (const s of NAV_SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= 150) current = s.id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.nav initial={{ y: -100 }} animate={{ y: 0 }} transition={{ duration: 0.5 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled || open ? "glass-nav py-3" : "bg-transparent py-5"}`}
    >
      <div className="max-w-6xl mx-auto px-6 sm:px-8 flex items-center justify-between gap-4">
        <a href="/" onClick={() => setOpen(false)} className="font-serif text-xl font-semibold tracking-tight text-premium-900">
          Dhruv Grover
        </a>

        <div className="hidden md:flex items-center gap-1">
          {NAV_SECTIONS.map((s) => (
            <a key={s.id} href={`/#${s.id}`}
              className={`relative px-4 py-2 text-sm rounded-full tracking-wide transition-colors ${active === s.id ? "text-premium-900 font-medium" : "text-premium-600 hover:text-premium-900"}`}
            >
              {active === s.id && (
                <motion.span layoutId="pill" className="absolute inset-0 bg-white/70 shadow-sm border border-premium-200/50 rounded-full"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }} />
              )}
              <span className="relative z-10">{s.label}</span>
            </a>
          ))}
          <a href="/blog" className="px-4 py-2 text-sm rounded-full tracking-wide text-premium-600 hover:text-premium-900 transition-colors">Blog</a>
        </div>

        <div className="flex items-center gap-2">
          <a href={RESUME_URL} target="_blank" rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full bg-premium-900 text-premium-50 hover:bg-premium-800 transition-colors"
          >
            <FileText size={15} strokeWidth={1.75} /> Resume
          </a>
          <button onClick={() => setOpen(!open)} aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}
            className="md:hidden p-2 rounded-full hover:bg-premium-100 transition-colors"
          >
            {open ? <X size={20} className="text-premium-700" /> : <Menu size={20} className="text-premium-700" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="absolute inset-x-0 top-full bg-premium-50/95 backdrop-blur-2xl border-b border-premium-200/50 md:hidden"
          >
            <div className="px-6 py-4 space-y-2">
              {NAV_SECTIONS.map((s) => (
                <a key={s.id} href={`/#${s.id}`} onClick={() => setOpen(false)}
                  className={`block px-5 py-3.5 rounded-xl text-sm tracking-wide transition-colors ${active === s.id ? "bg-white shadow-sm border border-premium-200/30 text-premium-900 font-medium" : "text-premium-600 hover:bg-premium-100/50"}`}
                >{s.label}</a>
              ))}
              <a href="/blog" onClick={() => setOpen(false)} className="block px-5 py-3.5 rounded-xl text-sm tracking-wide text-premium-600 hover:bg-premium-100/50">Blog</a>
              <a href={RESUME_URL} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)}
                className="flex items-center gap-2 px-5 py-3.5 rounded-xl text-sm font-medium bg-premium-900 text-premium-50"
              >
                <FileText size={15} strokeWidth={1.75} /> Resume
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.nav>
  );
}
