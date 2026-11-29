"use client";

import { motion } from "framer-motion";
import { Github, Brain, Activity, MessageSquare, Scan, Plane, Image, ArrowUpRight } from "lucide-react";

const projects = [
  {
    title: "ThinkFlow", sub: "AI Leadership Insight Agent", featured: true,
    desc: "Agentic RAG with LangGraph ReAct orchestration and hybrid retrieval (vector + BM25 via Reciprocal Rank Fusion) — ~20% better top-5 recall than vector search alone. Includes tools for web search, sandboxed code execution for chart generation, and PDF/DOCX ingestion at 10K+ chunk scale.",
    tags: ["LangGraph", "ChromaDB", "Hybrid RAG", "Sentence-Transformers"], icon: Brain, github: "https://github.com/dhruvgrover1251/ThinkFlow",
  },
  { title: "Action Recognition", sub: "Domain Adaptation — IIT Roorkee", desc: "Skeleton-based action recognition with cross-view domain adaptation via DANN.", tags: ["LSTM", "DANN", "PyTorch"], icon: Activity, github: null },
  { title: "Brain Tumor Detection", sub: "Medical Image Classification", desc: "99.3% accuracy with fine-tuned VGG16 on MRI scans.", tags: ["TensorFlow", "VGG16", "Transfer Learning"], icon: Scan, github: "https://github.com/dhruvgrover1251/Brain_Tumor_Detection_Project" },
  { title: "Sentiment Generator", sub: "Inter-IIT Tech Meet 9.0", desc: "Aspect-based sentiment analysis using BERT-SPC for multi-brand opinion extraction.", tags: ["BERT", "NLP", "Fine-tuning"], icon: MessageSquare, github: null },
  { title: "AUVSI-SUAS 2021", sub: "Autonomous Drone — Maryland, USA", desc: "Autonomous hexacopter with onboard deep learning for real-time object detection.", tags: ["YOLO", "Object Detection", "Embedded AI"], icon: Plane, github: null },
  { title: "Playing with GANs", sub: "Generative Adversarial Networks", desc: "DCGANs on CelebA and MNIST — face and digit generation.", tags: ["PyTorch", "DCGAN", "Generative AI"], icon: Image, github: "https://github.com/dhruvgrover1251/Playing_with_GANs" },
];

type Project = (typeof projects)[number];

function CardBody({ p }: { p: Project }) {
  const Icon = p.icon;
  return (
    <>
      <div className="flex items-start justify-between mb-6">
        <div className="w-12 h-12 rounded-xl bg-premium-100 flex items-center justify-center border border-premium-200/50 group-hover:bg-accent/10 group-hover:border-accent/20 transition-all duration-300">
          <Icon size={20} className="text-premium-700 group-hover:text-accent transition-colors" />
        </div>
        {p.github && (
          <span className="flex items-center gap-1 text-xs font-medium text-premium-500 group-hover:text-premium-900 transition-colors">
            <Github size={16} strokeWidth={1.5} /> Code <ArrowUpRight size={14} />
          </span>
        )}
      </div>
      {p.featured && <span className="self-start mb-3 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-accent/10 text-accent uppercase tracking-widest">Featured</span>}
      <h3 className={`${p.featured ? "text-2xl md:text-3xl" : "text-xl"} font-serif font-semibold text-premium-900 mb-2`}>{p.title}</h3>
      <p className="text-sm font-medium text-accent tracking-wide mb-3">{p.sub}</p>
      <p className={`${p.featured ? "text-base md:text-lg" : "text-base"} text-premium-600 leading-relaxed mb-6 ${p.featured ? "" : "flex-grow"}`}>{p.desc}</p>
      <div className={`flex flex-wrap gap-1.5 ${p.featured ? "" : "mt-auto"}`}>
        {p.tags.map((t) => <span key={t} className="px-2.5 py-1 text-xs rounded-lg bg-premium-100/60 text-premium-600 border border-premium-200/40">{t}</span>)}
      </div>
    </>
  );
}

function Card({ p, i }: { p: Project; i: number }) {
  const cls = `group h-full flex flex-col glass-card p-8 rounded-2xl ${p.featured ? "lg:col-span-2 lg:row-span-2 lg:justify-center" : ""} ${p.github ? "hover:-translate-y-1" : ""}`;
  const anim = { initial: { opacity: 0, y: 24 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: "-60px" }, transition: { duration: 0.5, delay: (i % 3) * 0.06 } };

  return p.github ? (
    <motion.a {...anim} href={p.github} target="_blank" rel="noopener noreferrer" className={cls} aria-label={`${p.title} on GitHub`}>
      <CardBody p={p} />
    </motion.a>
  ) : (
    <motion.div {...anim} className={cls}><CardBody p={p} /></motion.div>
  );
}

export default function Projects() {
  return (
    <section id="projects" className="py-20 md:py-28 bg-premium-100/60 border-y border-premium-200/50">
      <div className="max-w-6xl mx-auto px-6 sm:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-14 md:mb-16">
          <h2 className="text-4xl md:text-5xl font-serif font-semibold text-premium-900 mb-4 tracking-tight">Selected Projects</h2>
          <p className="text-lg text-premium-600 tracking-wide max-w-2xl">From agentic RAG systems to autonomous drones.</p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((p, i) => <Card key={p.title} p={p} i={i} />)}
        </div>
      </div>
    </section>
  );
}
