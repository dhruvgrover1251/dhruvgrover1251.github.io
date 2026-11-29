"use client";

import { motion } from "framer-motion";
import { BrainCircuit, Database, GitMerge } from "lucide-react";

const services = [
  {
    title: "LLM Fine-tuning & RAG",
    description: "Custom RAG pipelines and fine-tuned open-source LLMs (LoRA/QLoRA, distillation) tailored to your domain, served efficiently with vLLM or SGLang.",
    icon: BrainCircuit,
  },
  {
    title: "Agent Evaluation",
    description: "Benchmarks and simulation-based test suites for voice and chat agents, so you catch failures in task completion and compliance before your users do.",
    icon: GitMerge,
  },
  {
    title: "Data & MLOps",
    description: "Spark and Databricks pipelines at scale, plus low-latency model APIs on Kubernetes with continuous evaluation.",
    icon: Database,
  },
];

export default function Consulting() {
  return (
    <section id="consulting" className="py-20 md:py-28">
      <div className="max-w-6xl mx-auto px-6 sm:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-14 md:mb-16">
          <h2 className="text-4xl md:text-5xl font-serif font-semibold text-premium-900 mb-4 tracking-tight">Consulting & Freelance</h2>
          <p className="text-lg text-premium-600 tracking-wide max-w-2xl">Available for short-term projects and technical consulting.</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {services.map((s, i) => {
            const Icon = s.icon;
            return (
              <motion.div key={s.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.08 }}
                className="glass-card p-8 rounded-2xl flex flex-col"
              >
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-white border border-premium-200/50 shadow-sm mb-6">
                  <Icon size={22} className="text-accent" strokeWidth={1.5} />
                </div>
                <h3 className="text-xl md:text-2xl font-serif font-semibold text-premium-900 mb-3 tracking-tight">{s.title}</h3>
                <p className="text-premium-600 leading-relaxed">{s.description}</p>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-10">
          <a href="#contact" className="premium-button inline-flex items-center gap-2">Discuss a project <span aria-hidden>&rarr;</span></a>
        </div>
      </div>
    </section>
  );
}
