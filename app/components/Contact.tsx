"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Mail, Linkedin, Github, Phone, ArrowUpRight, Copy, Check, type LucideIcon } from "lucide-react";
import { EMAIL, GITHUB_URL, LINKEDIN_URL } from "../lib/site";

type Link = { label: string; value: string; href: string; icon: LucideIcon; copy?: boolean };

const links: Link[] = [
  { label: "Email", value: EMAIL, href: `mailto:${EMAIL}`, icon: Mail, copy: true },
  { label: "Phone", value: "+91 8689033775", href: "tel:+918689033775", icon: Phone, copy: true },
  { label: "LinkedIn", value: "dhruv-grover", href: LINKEDIN_URL, icon: Linkedin },
  { label: "GitHub", value: "dhruvgrover1251", href: GITHUB_URL, icon: Github },
];

function ContactCard({ l, index }: { l: Link; index: number }) {
  const Icon = l.icon;
  const [copied, setCopied] = useState(false);
  const external = l.href.startsWith("http");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(l.value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable; the link still works */
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: index * 0.05 }}
      className="group flex items-center gap-2 p-2 rounded-2xl bg-premium-800/60 border border-premium-700 hover:border-premium-500 transition-colors"
    >
      <a href={l.href} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}
        className="flex flex-1 min-w-0 items-center gap-4 p-3 rounded-xl"
      >
        <div className="w-11 h-11 rounded-xl bg-premium-700/60 flex items-center justify-center shrink-0">
          <Icon size={20} className="text-premium-300 group-hover:text-white transition-colors" strokeWidth={1.5} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold text-premium-400 uppercase tracking-widest mb-0.5">{l.label}</p>
          <p className="text-base font-medium text-premium-50 truncate">{l.value}</p>
        </div>
        {!l.copy && <ArrowUpRight size={18} className="text-premium-400 group-hover:text-white transition-colors shrink-0" strokeWidth={1.5} />}
      </a>
      {l.copy && (
        <button onClick={copy} aria-label={`Copy ${l.label.toLowerCase()}`} title="Copy"
          className="p-3 mr-1 rounded-xl text-premium-400 hover:text-white hover:bg-premium-700/60 transition-colors shrink-0"
        >
          {copied ? <Check size={18} className="text-emerald-400" strokeWidth={2} /> : <Copy size={18} strokeWidth={1.5} />}
        </button>
      )}
    </motion.div>
  );
}

export default function Contact() {
  return (
    <section id="contact" className="py-20 md:py-28 bg-premium-900">
      <div className="max-w-4xl mx-auto px-6 sm:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="text-center mb-14">
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-serif font-semibold text-premium-50 mb-6 tracking-tight">
            Let&apos;s Build Something <span className="italic text-[#c9b9a3]">Together</span>
          </h2>
          <p className="text-lg text-premium-400 max-w-lg mx-auto tracking-wide">Open to ML roles, research collaborations and interesting problems.</p>
        </motion.div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto">
          {links.map((l, i) => <ContactCard key={l.label} l={l} index={i} />)}
        </div>
      </div>
    </section>
  );
}
