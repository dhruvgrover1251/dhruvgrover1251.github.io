import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { POSTS } from "../blog/posts";

// Latest posts on the homepage. Plain links (no client JS) so crawlers follow them.
export default function Writing() {
  const posts = [...POSTS].sort((a, b) => b.date.localeCompare(a.date) || b.slug.localeCompare(a.slug)).slice(0, 3);
  return (
    <section id="writing" className="py-20 md:py-28">
      <div className="max-w-6xl mx-auto px-6 sm:px-8">
        <div className="mb-12 md:mb-14 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h2 className="text-4xl md:text-5xl font-serif font-semibold text-premium-900 mb-4 tracking-tight">Writing</h2>
            <p className="text-lg text-premium-600 tracking-wide max-w-2xl">Interactive explainers on how LLMs work, built up from the math.</p>
          </div>
          <Link href="/blog" className="inline-flex items-center gap-1 text-sm font-medium text-premium-600 hover:text-premium-900 transition-colors">
            All posts <ArrowUpRight size={14} />
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {posts.map((p) => (
            <Link key={p.slug} href={`/blog/${p.slug}`} className="group glass-card p-8 rounded-2xl flex flex-col hover:-translate-y-1 transition-transform">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-accent mb-3">{p.series}</span>
              <h3 className="text-xl md:text-2xl font-serif font-semibold text-premium-900 mb-3 group-hover:text-accent transition-colors">{p.title}</h3>
              <p className="text-base text-premium-600 leading-relaxed mb-6 flex-grow">{p.description}</p>
              <span className="text-sm text-premium-500 flex items-center gap-1">
                {p.dateLabel} · Read <ArrowUpRight size={14} />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
