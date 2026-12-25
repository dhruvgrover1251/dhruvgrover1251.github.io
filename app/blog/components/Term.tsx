"use client";

import { useState } from "react";

// A word with a dotted underline. Hover (or tap on phones) shows its exact definition.
export default function Term({ children, tip }: { children: React.ReactNode; tip: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="group relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        aria-expanded={open}
        className="underline decoration-dotted decoration-premium-400 underline-offset-4 cursor-help"
      >
        {children}
      </button>
      <span
        role="tooltip"
        className={`absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-30 w-[24rem] max-sm:fixed max-sm:inset-x-3 max-sm:bottom-4 max-sm:left-3 max-sm:translate-x-0 max-sm:w-auto max-sm:mb-0 rounded-xl bg-[#111318] px-4 py-3 text-left font-sans text-[14px] leading-relaxed text-[#e4e4e7] shadow-2xl transition-opacity duration-150 group-hover:opacity-100 group-hover:pointer-events-auto ${open ? "opacity-100" : "opacity-0 pointer-events-none"}`}
      >
        {tip}
      </span>
    </span>
  );
}
