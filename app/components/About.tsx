"use client";

import { motion } from "framer-motion";
import { GraduationCap, Guitar, Music, Volleyball, Trophy } from "lucide-react";

const hobbies = [
  { name: "Guitar", icon: Guitar },
  { name: "Music", icon: Music },
  { name: "Badminton", icon: Volleyball },
  { name: "Cricket", icon: Trophy },
];

const coursework = ["Deep Learning Specialization (deeplearning.ai)", "Machine Learning", "Generative Networks", "Linear Algebra", "Data Mining"];

export default function About() {
  return (
    <section id="about" className="py-20 md:py-28 bg-premium-100/60 border-y border-premium-200/50">
      <div className="max-w-5xl mx-auto px-6 sm:px-8">
        <motion.h2 initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
          className="text-4xl md:text-5xl font-serif font-semibold text-premium-900 mb-12 tracking-tight"
        >About</motion.h2>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
            className="lg:col-span-3 glass-card p-8 rounded-2xl"
          >
            <div className="flex items-start gap-5 mb-6">
              <div className="shrink-0 w-12 h-12 rounded-xl bg-white border border-premium-200/50 shadow-sm flex items-center justify-center">
                <GraduationCap size={24} className="text-accent" strokeWidth={1.5} />
              </div>
              <div>
                <h3 className="text-xl md:text-2xl font-serif font-semibold text-premium-900 mb-1">IIT Roorkee</h3>
                <p className="text-premium-600 mb-3">Bachelor of Technology · 2019 – 2023</p>
                <span className="inline-block px-3 py-1 rounded-full text-sm font-medium bg-accent/10 border border-accent/20 text-accent">CGPA 9.172</span>
              </div>
            </div>
            <h4 className="text-xs font-semibold uppercase tracking-widest text-premium-500 mb-3">Relevant Coursework</h4>
            <div className="flex flex-wrap gap-2">
              {coursework.map((c) => <span key={c} className="px-3 py-1.5 text-sm rounded-lg bg-premium-50 border border-premium-200/60 text-premium-600">{c}</span>)}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: 0.08 }}
            className="lg:col-span-2 glass-card p-8 rounded-2xl"
          >
            <h3 className="text-xl md:text-2xl font-serif font-semibold text-premium-900 mb-2">Beyond Code</h3>
            <p className="text-premium-600 mb-6">What I do when I&apos;m not training models.</p>
            <div className="grid grid-cols-2 gap-3">
              {hobbies.map(({ name, icon: Icon }) => (
                <div key={name} className="flex items-center gap-3 px-4 py-3 rounded-xl bg-white border border-premium-200/60">
                  <Icon size={18} className="text-accent" strokeWidth={1.5} />
                  <span className="text-sm font-medium text-premium-800">{name}</span>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
