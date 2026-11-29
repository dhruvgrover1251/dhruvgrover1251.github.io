"use client";

import { motion } from "framer-motion";

const cats = [
  { title: "LLMs & GenAI", skills: ["Fine-tuning (LoRA / QLoRA)", "Synthetic Data Distillation", "RAG Pipelines", "Agentic AI", "Prompt Engineering", "Claude, Gemini, Gemma, Qwen, LLaMA"] },
  { title: "Evaluation", skills: ["Voice Agent Benchmarking", "Simulation-based Evals", "LLM-as-Judge", "A/B Testing"] },
  { title: "Serving & Infrastructure", skills: ["vLLM", "SGLang", "llama.cpp", "FastAPI", "Kubernetes", "Docker", "TrueFoundry"] },
  { title: "Data", skills: ["Apache Spark", "PySpark", "Databricks", "Scala", "SQL"] },
  { title: "ML Foundations", skills: ["PyTorch", "TensorFlow", "HuggingFace", "BERT & Transformers", "NLP", "Computer Vision", "Time Series", "Anomaly Detection"] },
  { title: "Languages", skills: ["Python", "Scala", "C++", "SQL"] },
];

export default function Skills() {
  return (
    <section id="skills" className="py-20 md:py-28">
      <div className="max-w-5xl mx-auto px-6 sm:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-14 md:mb-16">
          <h2 className="text-4xl md:text-5xl font-serif font-semibold text-premium-900 mb-4 tracking-tight">Skills & Tech Stack</h2>
          <p className="text-lg text-premium-600 tracking-wide">Tools and technologies I use to build and evaluate AI systems.</p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12">
          {cats.map((c, ci) => (
            <motion.div key={c.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ delay: (ci % 2) * 0.08 }}
            >
              <h3 className="text-sm font-semibold uppercase tracking-widest text-accent mb-4">{c.title}</h3>
              <div className="flex flex-wrap gap-2">
                {c.skills.map((s) => (
                  <span key={s} className="px-3.5 py-1.5 text-sm rounded-lg bg-white border border-premium-200/70 text-premium-700">{s}</span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
