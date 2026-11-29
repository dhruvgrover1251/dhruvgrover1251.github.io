"use client";

import { motion } from "framer-motion";

const stats = [
  { value: "200K+", label: "Calls summarized daily" },
  { value: "1M+", label: "Accounts orchestrated" },
  { value: "100+", label: "RPS fine-tuned LLM serving" },
  { value: "$5M+", label: "Client savings delivered" },
];

export default function Stats() {
  return (
    <section aria-label="Impact" className="bg-premium-900 py-14 md:py-16">
      <div className="max-w-6xl mx-auto px-6 sm:px-8">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-10 gap-x-6">
          {stats.map((s, i) => (
            <motion.div key={s.label} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="text-center lg:border-l lg:first:border-l-0 border-premium-700"
            >
              <div className="text-4xl sm:text-5xl font-serif font-semibold text-premium-50 mb-2 tabular-nums">{s.value}</div>
              <div className="text-xs sm:text-sm font-medium tracking-wide text-premium-400 uppercase">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
