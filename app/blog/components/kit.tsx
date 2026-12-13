// One color per idea, used in every figure and equation of a post.
export const C = {
  q: "#5b9cf5",      // query
  k: "#f0b44c",      // key
  v: "#55c48f",      // value
  out: "#f4f4f5",    // attention output
  weight: "#8fb3ff", // model weights / memory traffic
  kv: "#b48cf2",     // KV cache
  math: "#ef7d6a",   // compute
  grid: "#2a2d35",
  ink: "#c9ccd3",
  dim: "#6b7080",
  panel: "#111318",
};

// Same hues, darker, for text on the light page.
export const CL = { q: "#2f6fe0", k: "#c27803", v: "#16924f", kv: "#7c4dd6", weight: "#3d6fd1", math: "#d4513b" };

export function Figure({ children, caption, wide = true }: { children: React.ReactNode; caption?: React.ReactNode; wide?: boolean }) {
  return (
    <figure className={`my-12 ${wide ? "lg:-mx-36" : ""}`}>
      <div className="rounded-2xl p-5 sm:p-7 text-[#c9ccd3] shadow-[0_20px_60px_-20px_rgba(0,0,0,0.45)]" style={{ background: `radial-gradient(120% 120% at 0% 0%, #1a1d25 0%, ${C.panel} 60%)` }}>
        {children}
      </div>
      {caption && <figcaption className="mt-3 px-1 text-[13px] leading-relaxed text-premium-500 font-sans">{caption}</figcaption>}
    </figure>
  );
}

// Wraps a wide SVG so it keeps a readable size on phones; swipe to see the rest.
export function Wide({ children, min = 640 }: { children: React.ReactNode; min?: number }) {
  return (
    <div className="-mx-5 sm:mx-0 px-5 sm:px-0 overflow-x-auto overscroll-x-contain">
      <div style={{ minWidth: min }}>{children}</div>
      <p className="sm:hidden mt-1 text-[11px] text-white/35">Swipe sideways to see the whole figure →</p>
    </div>
  );
}

export function Pill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium transition-colors border ${active ? "bg-white text-[#111318] border-white" : "border-white/15 text-white/70 hover:text-white hover:border-white/40"}`}
    >{children}</button>
  );
}

export function Swatch({ color, children }: { color: string; children: React.ReactNode }) {
  return <span className="font-medium" style={{ color }}>{children}</span>;
}
