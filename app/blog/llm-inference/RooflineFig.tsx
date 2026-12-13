"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { C, Figure, Pill } from "../components/kit";

const MODELS = {
  l2: { label: "Llama-2-7B", params: 7e9, layers: 32, kvHeads: 32, dHead: 128 },
  l3: { label: "Llama-3-8B (GQA)", params: 8e9, layers: 32, kvHeads: 8, dHead: 128 },
};
const GPUS = {
  a100: { label: "A100", bw: 2e12, flops: 312e12, mem: 80e9 },
  h100: { label: "H100", bw: 3.35e12, flops: 989e12, mem: 80e9 },
};
const BYTES = 2;

const ms = (s: number) => { const v = s * 1e3; return v >= 100 ? `${v.toFixed(0)} ms` : v >= 1 ? `${v.toFixed(1)} ms` : `${v.toFixed(3)} ms`; };
const size = (b: number) => (b >= 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b >= 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);

// plot geometry (log-log)
const W = 600, H = 300, L = 58, R = 18, T = 18, B = 44;
const XMIN = 0.5, XMAX = 10000, YMIN = 0.5e12, YMAX = 2000e12;
const sx = (x: number) => L + ((Math.log10(x) - Math.log10(XMIN)) / (Math.log10(XMAX) - Math.log10(XMIN))) * (W - L - R);
const sy = (y: number) => H - B - ((Math.log10(y) - Math.log10(YMIN)) / (Math.log10(YMAX) - Math.log10(YMIN))) * (H - T - B);

function Slider({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <label className="block">
      <div className="flex justify-between text-[13px] mb-1">
        <span className="text-white/55">{label}</span>
        <span className="font-mono text-white">{value.toLocaleString()}</span>
      </div>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[#5b9cf5]" />
    </label>
  );
}

export default function RooflineFig() {
  const [mk, setMk] = useState<keyof typeof MODELS>("l2");
  const [gk, setGk] = useState<keyof typeof GPUS>("a100");
  const [prompt, setPrompt] = useState(1000);
  const [output, setOutput] = useState(100);
  const [batch, setBatch] = useState(1);
  const m = MODELS[mk], g = GPUS[gk];

  const wBytes = m.params * BYTES;
  const kvTok = 2 * m.layers * m.kvHeads * m.dHead * BYTES;

  // prefill of one prompt
  const preMem = wBytes / g.bw, preMath = (2 * m.params * prompt) / g.flops, pre = Math.max(preMem, preMath);
  const preI = (2 * m.params * prompt) / wBytes;

  // one decode step for the batch, at context = prompt
  const kvRead = batch * prompt * kvTok;
  const decMemW = wBytes / g.bw, decMemKV = kvRead / g.bw, decMath = (2 * m.params * batch) / g.flops;
  const dec = Math.max(decMemW + decMemKV, decMath);
  const decI = (2 * m.params * batch) / (wBytes + kvRead);

  let total = pre;
  for (let i = 1; i < output; i++) {
    const kv = (batch * (prompt + i) * kvTok) / g.bw;
    total += Math.max(decMemW + kv, decMath);
  }
  const kvTotal = batch * (prompt + output) * kvTok;
  const fits = wBytes + kvTotal <= g.mem;
  const ridge = g.flops / g.bw;
  const att = (i: number) => Math.min(g.flops, g.bw * i);

  const roof = `M ${sx(XMIN)} ${sy(att(XMIN))} L ${sx(ridge)} ${sy(g.flops)} L ${sx(XMAX)} ${sy(g.flops)}`;
  const points = [
    { name: "prefill", i: preI, color: C.math },
    { name: "decode", i: decI, color: C.q },
  ];

  return (
    <Figure caption={<>A roofline plot. The x axis is math per byte read from memory. Left of the bend, memory bandwidth sets the speed. Right of it, the math units do. Ideal peak numbers in fp16. Attention FLOPs and kernel overhead are ignored, and real GPUs reach roughly 50 to 80% of peak.</>}>
      <div className="flex flex-wrap gap-2 mb-5">
        {Object.entries(MODELS).map(([k, v]) => <Pill key={k} active={mk === k} onClick={() => setMk(k as keyof typeof MODELS)}>{v.label}</Pill>)}
        <span className="w-px bg-white/15 mx-1" />
        {Object.entries(GPUS).map(([k, v]) => <Pill key={k} active={gk === k} onClick={() => setGk(k as keyof typeof GPUS)}>{v.label}</Pill>)}
      </div>

      <div className="grid lg:grid-cols-[1.35fr_1fr] gap-6 items-start">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto">
          {[1, 10, 100, 1000, 10000].map((x) => (
            <g key={x}>
              <line x1={sx(x)} x2={sx(x)} y1={T} y2={H - B} stroke={C.grid} />
              <text x={sx(x)} y={H - B + 16} textAnchor="middle" fontSize="11" fill={C.dim} fontFamily="ui-monospace, monospace">{x.toLocaleString()}</text>
            </g>
          ))}
          {[1e12, 10e12, 100e12, 1000e12].map((y) => (
            <g key={y}>
              <line x1={L} x2={W - R} y1={sy(y)} y2={sy(y)} stroke={C.grid} />
              <text x={L - 8} y={sy(y) + 4} textAnchor="end" fontSize="11" fill={C.dim} fontFamily="ui-monospace, monospace">{y / 1e12}</text>
            </g>
          ))}
          <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" fontSize="11" fill={C.dim}>FLOPs per byte read</text>
          <text x={14} y={(T + H - B) / 2} textAnchor="middle" fontSize="11" fill={C.dim} transform={`rotate(-90 14 ${(T + H - B) / 2})`}>TFLOPS reached</text>

          <motion.path d={`${roof} L ${sx(XMAX)} ${H - B} L ${sx(XMIN)} ${H - B} Z`} fill="url(#roofFill)" initial={false} animate={{ d: `${roof} L ${sx(XMAX)} ${H - B} L ${sx(XMIN)} ${H - B} Z` }} />
          <defs>
            <linearGradient id="roofFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={C.weight} stopOpacity="0.18" />
              <stop offset="100%" stopColor={C.weight} stopOpacity="0" />
            </linearGradient>
          </defs>
          <motion.path initial={false} animate={{ d: roof }} fill="none" stroke={C.ink} strokeWidth={2} />
          <text x={sx(ridge) + 6} y={sy(g.flops) - 8} fontSize="11" fill={C.ink} fontFamily="ui-monospace, monospace">peak {g.flops / 1e12} TFLOPS</text>
          <text x={sx(3)} y={sy(att(3)) - 10} fontSize="11" fill={C.ink} fontFamily="ui-monospace, monospace" transform={`rotate(-27 ${sx(3)} ${sy(att(3)) - 10})`}>{g.bw / 1e12} TB/s</text>

          {points.map((p) => (
            <motion.g key={p.name} initial={false} animate={{ x: sx(Math.min(Math.max(p.i, XMIN), XMAX)), y: sy(att(p.i)) }} transition={{ type: "spring", stiffness: 110, damping: 16 }}>
              <circle r={14} fill={p.color} fillOpacity={0.18} />
              <circle r={6} fill={p.color} />
              <text x={10} y={22} fontSize="12" fill={p.color} fontFamily="ui-monospace, monospace">{p.name}</text>
            </motion.g>
          ))}
        </svg>

        <div className="space-y-4">
          <Slider label="Prompt tokens" value={prompt} min={10} max={8000} onChange={setPrompt} />
          <Slider label="Output tokens" value={output} min={1} max={1000} onChange={setOutput} />
          <Slider label="Batch (users decoding together)" value={batch} min={1} max={128} onChange={setBatch} />

          <div>
            <div className="flex justify-between text-xs text-white/50 mb-1.5"><span>one decode step</span><span className="font-mono text-white">{ms(dec)}</span></div>
            <div className="h-3 rounded-full bg-white/10 overflow-hidden flex">
              <motion.div animate={{ width: `${(decMemW / Math.max(dec, decMemW + decMemKV)) * 100}%` }} style={{ background: C.weight }} />
              <motion.div animate={{ width: `${(decMemKV / Math.max(dec, decMemW + decMemKV)) * 100}%` }} style={{ background: C.kv }} />
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-white/50 [&>span]:whitespace-nowrap">
              <span><span style={{ color: C.weight }}>■</span> weights {ms(decMemW)}</span>
              <span><span style={{ color: C.kv }}>■</span> KV cache {ms(decMemKV)}</span>
              <span><span style={{ color: C.math }}>■</span> math {ms(decMath)}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { k: "first token", v: ms(pre), c: C.math },
          { k: "each next token", v: ms(dec), c: C.q },
          { k: "throughput", v: `${Math.round(batch / dec).toLocaleString()} tok/s`, c: C.ink },
          { k: "KV cache", v: size(kvTotal), c: C.kv },
        ].map((s) => (
          <div key={s.k} className="rounded-xl bg-white/[0.04] border border-white/10 p-3">
            <div className="text-[11px] uppercase tracking-wider text-white/45">{s.k}</div>
            <div className="font-mono text-lg mt-0.5" style={{ color: s.c }}>{s.v}</div>
          </div>
        ))}
      </div>
      <p className="mt-4 text-[15px] leading-relaxed text-white/75">
        Whole request: {ms(total)}. The cache costs {size(kvTok)} per token.{" "}
        {fits ? `Weights plus cache fit in ${g.mem / 1e9} GB.` : <span className="text-[#ff9b8a]">Weights plus cache need {size(wBytes + kvTotal)}, more than {g.mem / 1e9} GB. Lower the batch or the context.</span>}
      </p>
    </Figure>
  );
}
