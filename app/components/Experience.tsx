"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import Rich from "./Rich";

const experiences = [
  {
    company: "Prodigal", role: "Machine Learning Engineer", location: "Mumbai, India", period: "Feb 2025 – Present", current: true,
    bullets: [
      "Fine-tuned open-source LLMs (**Gemma 4, Qwen2.5**) for multi-label classification via **LoRA/QLoRA** and synthetic data distillation — **9% F1 gain** and **~200ms lower latency**, served with vLLM, SGLang and llama.cpp at **100+ RPS under 500ms**.",
      "Building **benchmarking and simulation-based evaluation** for voice agents — LLM-simulated callers run multi-turn conversations against the agent to stress-test task completion, compliance and escalation before release, alongside production evals on **100K+ monthly calls**.",
      "Built an agentic ML platform on Databricks orchestrating delivery to **1M+ accounts** — a state-machine architecture with Claude-driven strategy generation and best-time-to-contact models across **40+ strategies**.",
      "Real-time summarization for **200K+ daily calls** — BERT-based NER redaction (**90% F1**) and fine-tuned LLM summaries within **500ms–3s**, deployed as FastAPI services on Kubernetes.",
    ],
    tags: ["LLM Fine-tuning", "LoRA/QLoRA", "vLLM", "SGLang", "Voice Agent Evals", "Agent Simulation", "Claude", "PySpark", "Kubernetes"],
  },
  {
    company: "HiLabs", role: "Data Scientist", location: "Bangalore, India", period: "July 2023 – Feb 2025", current: false,
    bullets: [
      "Led information extraction from **1M+ webpages** using RAG pipelines, Gemini prompt engineering and fine-tuned open-source LLMs — **35% accuracy improvement**.",
      "Anomaly detection (FBProphet, ARIMA) on billions of payment records for Fortune 500 clients — **$700K revenue** and **$5M+ client savings**.",
      "Scaled Scala / Spark / PySpark pipelines powering real-time automated reporting.",
    ],
    tags: ["RAG", "Gemini", "Spark", "Scala", "Anomaly Detection"],
  },
  {
    company: "University of Alberta", role: "Research Intern — MITACS GRI", location: "Edmonton, Canada", period: "May – Aug 2022", current: false,
    bullets: [
      "Segmentation (U-Net vs MultiResU-Net) and image processing for droplet analysis in Gas-Metal-Arc Welding.",
      "Automated extraction of droplet position, velocity and detachment rate — **~80% less manual analysis**.",
    ],
    tags: ["U-Net", "Image Segmentation", "Computer Vision"],
  },
  {
    company: "University of Central Florida", role: "Research Intern", location: "Remote", period: "June 2021 – March 2022", current: false,
    bullets: [
      "Transformer + CNN models to quantify spurious features causing shortcut learning in video action recognition — bias increases of **up to 90%**. Submitted to **ECCV 2022**.",
      "Guided by Prof. Yogesh S. Rawat (UCF) and Vibhav Vineet (Microsoft Research).",
    ],
    tags: ["Transformers", "Video Understanding", "Bias Analysis"],
  },
];

function Item({ exp }: { exp: (typeof experiences)[0] }) {
  return (
    <motion.div initial={{ opacity: 0, x: -16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.5 }} className="relative pl-8 md:pl-12 pb-16 last:pb-0 pt-2"
    >
      <div className="absolute left-[3px] md:left-[5px] top-[14px] -translate-x-1/2">
        <div className={`w-3 h-3 rounded-full ${exp.current ? "bg-accent shadow-[0_0_10px_rgba(155,138,115,0.5)]" : "bg-premium-300"} ring-4 ring-premium-50`} />
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-3 text-sm text-premium-500 font-medium tracking-wide">
        <span>{exp.period}</span>
        <span className="w-1 h-1 rounded-full bg-premium-300" />
        <span>{exp.location}</span>
        {exp.current && <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-accent/10 text-accent uppercase tracking-widest">Current</span>}
      </div>

      <h3 className="text-2xl md:text-3xl font-serif font-semibold text-premium-900 mb-1">{exp.company}</h3>
      <p className="text-lg text-premium-600 mb-6">{exp.role}</p>

      <ul className="space-y-4 mb-8">
        {exp.bullets.map((b, i) => (
          <li key={i} className="flex gap-4 text-base text-premium-700 leading-relaxed">
            <span className="shrink-0 mt-2.5 w-1.5 h-1.5 rounded-full bg-accent/60" /><span><Rich text={b} /></span>
          </li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-2">
        {exp.tags.map((t) => <span key={t} className="px-3 py-1 text-xs rounded-full bg-premium-100 text-premium-600 border border-premium-200/50">{t}</span>)}
      </div>
    </motion.div>
  );
}

export default function Experience() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const h = useTransform(scrollYProgress, [0.05, 0.85], ["0%", "100%"]);

  return (
    <section ref={ref} id="experience" className="py-20 md:py-28">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-16 md:mb-20">
          <h2 className="text-4xl md:text-5xl font-serif font-semibold text-premium-900 mb-4 tracking-tight">Experience</h2>
          <p className="text-lg text-premium-600 tracking-wide">From research labs to production systems serving millions.</p>
        </motion.div>
        <div className="relative">
          <div className="absolute left-[3px] md:left-[5px] top-4 bottom-4 w-[2px] bg-premium-200/60" aria-hidden>
            <motion.div style={{ height: h }} className="relative w-full bg-gradient-to-b from-accent to-accent/10">
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-1/2 w-4 h-4 rounded-full bg-accent shadow-[0_0_12px_rgba(155,138,115,0.8)] ring-4 ring-premium-50" />
            </motion.div>
          </div>
          {experiences.map((e) => <Item key={e.company} exp={e} />)}
        </div>
      </div>
    </section>
  );
}
