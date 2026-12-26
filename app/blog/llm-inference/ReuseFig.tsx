"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { C, Figure, Pill, Wide } from "../components/kit";

// A100, fp16: ~2 TB/s from HBM, ~312 TFLOPS. Llama-2-7B: 14 GB of weights.
const BW = 2e12, PEAK = 312e12, P = 7e9, NEEDED = PEAK / BW; // ≈ 156 FLOPs per byte
const PRESETS = [
  { n: 1, label: "Decode, 1 user" },
  { n: 64, label: "Decode, 64 users" },
  { n: 1000, label: "Prefill, 1000 tokens" },
];
// Whole token counts the slider can land on (it can't be 2.7 tokens).
const STEPS = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1000, 2048];
const ms = (s: number) => (s * 1e3 >= 1 ? `${(s * 1e3).toFixed(1)} ms` : `${(s * 1e3).toFixed(3)} ms`);

export default function ReuseFig() {
  const [idx, setIdx] = useState(0); // whole numbers of tokens only
  const n = STEPS[idx];
  const util = Math.min(1, n / NEEDED);
  const memT = (P * 2) / BW;
  const compT = (2 * P * n) / PEAK;
  const t = Math.max(memT, compT);
  const rowsShown = Math.min(n, 18);
  const setN = (v: number) => setIdx(STEPS.indexOf(v));

  return (
    <Figure caption={<>Every weight travels from GPU memory to the chip once per forward pass and costs 2 bytes. Once it&apos;s on the chip, each token row that uses it costs 2 FLOPs. More rows per trip means more math per byte. Numbers are for Llama-2-7B on an A100.</>}>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        {PRESETS.map((p) => <Pill key={p.n} active={n === p.n} onClick={() => setN(p.n)}>{p.label}</Pill>)}
      </div>

      <Wide min={600}>
      <svg viewBox="0 0 880 230" className="w-full h-auto">
        {/* HBM */}
        <rect x={10} y={30} width={220} height={170} rx={14} fill="rgba(143,179,255,0.06)" stroke="rgba(143,179,255,0.35)" />
        <text x={24} y={22} fontSize="12" fill={C.dim} fontFamily="ui-monospace, monospace">HBM memory, on the GPU · 14 GB of weights</text>
        {Array.from({ length: 48 }).map((_, i) => (
          <rect key={i} x={28 + (i % 8) * 24} y={48 + Math.floor(i / 8) * 24} width={18} height={18} rx={3} fill={C.weight} fillOpacity={0.25 + ((i * 37) % 10) / 25} />
        ))}

        {/* pipe */}
        <rect x={232} y={104} width={300} height={22} rx={11} fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.1)" />
        <text x={382} y={96} textAnchor="middle" fontSize="12" fill={C.dim} fontFamily="ui-monospace, monospace">~2 TB/s</text>
        <motion.rect y={107} width={16} height={16} rx={3} fill={C.weight}
          animate={{ x: [236, 512] }} transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }} />

        {/* chip */}
        <rect x={540} y={30} width={330} height={170} rx={14} fill="rgba(239,125,106,0.05)" stroke="rgba(239,125,106,0.35)" />
        <text x={554} y={22} fontSize="12" fill={C.dim} fontFamily="ui-monospace, monospace">GPU compute chip: math units</text>
        <rect x={560} y={100} width={30} height={30} rx={4} fill={C.weight} />
        <text x={575} y={150} textAnchor="middle" fontSize="11" fill={C.ink} fontFamily="ui-monospace, monospace">w</text>
        {Array.from({ length: rowsShown }).map((_, r) => {
          const y = 46 + (r * 140) / Math.max(rowsShown, 1);
          return (
            <motion.g key={r}>
              <line x1={600} y1={115} x2={640} y2={y + 3} stroke="rgba(255,255,255,0.08)" />
              <motion.rect x={644} y={y} width={190} height={Math.max(3, 120 / Math.max(rowsShown, 8))} rx={2} fill={C.math}
                animate={{ opacity: [0.15, 0.95, 0.15] }} transition={{ duration: 1.4, repeat: Infinity, delay: 1.0 + r * 0.01, times: [0, 0.2, 1] }} />
            </motion.g>
          );
        })}
        <text x={846} y={122} fontSize="13" fill={C.ink} fontFamily="ui-monospace, monospace" textAnchor="end">{n > rowsShown ? `× ${n.toLocaleString()} rows` : ""}</text>
      </svg>
      </Wide>

      <label className="block mt-4">
        <div className="flex justify-between text-sm mb-1.5">
          <span className="text-white/60">Token rows sharing one load of the weights</span>
          <span className="font-mono text-white">{n.toLocaleString()}</span>
        </div>
        <input type="range" min={0} max={STEPS.length - 1} step={1} value={idx} onChange={(e) => setIdx(Number(e.target.value))} className="w-full accent-[#ef7d6a]" />
        <div className="flex justify-between mt-1 font-mono text-[10px] text-white/40">
          {STEPS.map((v, i) => (
            <button key={v} type="button" onClick={() => setIdx(i)} className={i === idx ? "text-white" : "hover:text-white/70"}>{v}</button>
          ))}
        </div>
      </label>

      <div className="mt-5 grid sm:grid-cols-[1.4fr_1fr_1fr] gap-4 items-center">
        <div>
          <div className="flex justify-between text-xs text-white/50 mb-1.5">
            <span>math units busy</span><span className="font-mono text-white">{(util * 100).toFixed(util < 0.1 ? 1 : 0)}%</span>
          </div>
          <div className="h-3 rounded-full bg-white/10 overflow-hidden">
            <motion.div className="h-full rounded-full" style={{ background: `linear-gradient(90deg, ${C.weight}, ${C.math})` }} animate={{ width: `${util * 100}%` }} transition={{ type: "spring", stiffness: 140, damping: 20 }} />
          </div>
          <p className="mt-1.5 text-xs text-white/45">{n.toLocaleString()} FLOPs per byte. The A100 needs about {Math.round(NEEDED)} to stay busy.</p>
        </div>
        <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 text-center">
          <div className="text-[11px] uppercase tracking-wider text-white/45">read weights</div>
          <div className="font-mono text-lg" style={{ color: C.weight }}>{ms(memT)}</div>
        </div>
        <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 text-center">
          <div className="text-[11px] uppercase tracking-wider text-white/45">do the math</div>
          <div className="font-mono text-lg" style={{ color: C.math }}>{ms(compT)}</div>
        </div>
      </div>

      <p className="mt-4 text-[15px] leading-relaxed text-white/75">
        {compT < memT
          ? <>Memory-bound. The pass takes {ms(t)} because of the weight reads, and the math units wait for most of it. That&apos;s {ms(t / n)} per token.</>
          : <>Compute-bound. The math takes {ms(t)}, so the weight reads are hidden behind it. That&apos;s {ms(t / n)} per token.</>}
      </p>
    </Figure>
  );
}
