import type { Metadata } from "next";
import { POSTS } from "./posts";
import { JsonLd, blogJsonLd } from "../lib/seo";

export const metadata: Metadata = {
  title: "Blog",
  description: "Interactive explainers on transformers, LLM inference and ML systems by Dhruv Grover, ML Engineer at Prodigal.",
  alternates: { canonical: "/blog" },
  openGraph: { type: "website", url: "/blog", title: "Dhruv Grover's blog", description: "Interactive explainers on transformers, LLM inference and ML systems.", images: [{ url: "/og.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

export default function Blog() {
  return (
    <div>
      <JsonLd data={blogJsonLd(POSTS)} />
      <h1 className="font-serif text-5xl md:text-6xl font-semibold tracking-tight text-premium-900 mb-4">Blog</h1>
      <p className="text-lg text-premium-600 mb-14">Notes on LLMs, inference and ML systems, with figures you can play with.</p>
      <ul className="space-y-6">
        {POSTS.map((p) => (
          <li key={p.slug}>
            <a href={`/blog/${p.slug}`} className="group block rounded-2xl border border-premium-200 bg-white p-7 hover:border-premium-400 hover:-translate-y-0.5 transition-all">
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent mb-2">{p.series}</p>
              <h2 className="font-serif text-2xl md:text-3xl font-semibold text-premium-900 mb-3 group-hover:text-accent transition-colors">{p.title}</h2>
              <p className="text-premium-600 leading-relaxed mb-4">{p.description}</p>
              <div className="flex flex-wrap gap-2">
                {p.tags.map((t) => <span key={t} className="px-2.5 py-1 text-xs rounded-lg bg-premium-100 text-premium-600">{t}</span>)}
              </div>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
