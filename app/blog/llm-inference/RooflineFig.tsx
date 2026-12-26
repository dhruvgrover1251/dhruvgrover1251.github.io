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
const xFromPx = (px: number) => 10 ** (Math.log10(XMIN) + ((px - L) / (W - L - R)) * (Math.log10(XMAX) - Math.log10(XMIN)));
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
  const [hover, setHover] = useState<{ x: number; name?: string } | null>(null);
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
  const bound = (i: number) => (i < ridge ? "memory-bound" : "compute-bound");

  const roof = `M ${sx(XMIN)} ${sy(att(XMIN))} L ${sx(ridge)} ${sy(g.flops)} L ${sx(XMAX)} ${sy(g.flops)}`;
  const points = [
    { name: "prefill", i: preI, color: C.math },
    { name: "decode", i: decI, color: C.q },
  ];

  return (
    <Figure caption={<>A roofline plot. The x axis is how much math the GPU does for each byte it reads from memory. The line is the best speed possible at that ratio: it rises while memory is the limit (left of the dashed line) and goes flat once the math units are the limit (right of it). The first token depends only on the prompt length, so the output and batch sliders don&apos;t change it. Ideal peak numbers in fp16; attention FLOPs and kernel overhead are ignored, and real GPUs reach roughly 50 to 80% of peak.</>}>
      <div className="flex flex-wrap gap-2 mb-5">
        {Object.entries(MODELS).map(([k, v]) => <Pill key={k} active={mk === k} onClick={() => setMk(k as keyof typeof MODELS)}>{v.label}</Pill>)}
        <span className="w-px bg-white/15 mx-1" />
        {Object.entries(GPUS).map(([k, v]) => <Pill key={k} active={gk === k} onClick={() => setGk(k as keyof typeof GPUS)}>{v.label}</Pill>)}
      </div>

      <div className="grid lg:grid-cols-[1.35fr_1fr] gap-6 items-start">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto touch-none cursor-crosshair"
          onPointerLeave={() => setHover(null)}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const px = ((e.clientX - r.left) / r.width) * W;
            if (px < L || px > W - R) return setHover(null);
            // snap to a dot when the pointer is close to it
            const near = points.find((p) => Math.abs(sx(Math.min(Math.max(p.i, XMIN), XMAX)) - px) < 10);
            setHover(near ? { x: near.i, name: near.name } : { x: xFromPx(px) });
          }}>
          {[1, 10, 100, 1000, 10000].map((x) => (
            <g key={x}>
              <line x1={sx(x)} x2={sx(x)} y1={T} y2={H - B} stroke={C.grid} />
              <text x={sx(x)} y={H - B + 16} textAnchor={x === 10000 ? "end" : "middle"} fontSize="11" fill={C.dim} fontFamily="ui-monospace, monospace">{x.toLocaleString()}</text>
            </g>
          ))}
          {[1e12, 10e12, 100e12, 1000e12].map((y) => (
            <g key={y}>
              <line x1={L} x2={W - R} y1={sy(y)} y2={sy(y)} stroke={C.grid} />
              <text x={L - 8} y={sy(y) + 4} textAnchor="end" fontSize="11" fill={C.dim} fontFamily="ui-monospace, monospace">{y / 1e12}</text>
            </g>
          ))}
          <text x={(L + W - R) / 2} y={H - 6} textAnchor="middle" fontSize="11" fill={C.dim}>math per byte read (FLOPs per byte, log scale)</text>
          <text x={14} y={(T + H - B) / 2} textAnchor="middle" fontSize="11" fill={C.dim} transform={`rotate(-90 14 ${(T + H - B) / 2})`}>math done per second (TFLOPS, log)</text>

          <rect x={L} y={T} width={sx(ridge) - L} height={H - B - T} fill={C.weight} fillOpacity={0.05} />
          <rect x={sx(ridge)} y={T} width={W - R - sx(ridge)} height={H - B - T} fill={C.math} fillOpacity={0.05} />
          <line x1={sx(ridge)} x2={sx(ridge)} y1={T} y2={H - B} stroke={C.ink} strokeDasharray="4 4" strokeOpacity={0.6} />
          <text x={(L + sx(ridge)) / 2} y={H - B - 10} textAnchor="middle" fontSize="12" fill={C.weight} fontFamily="ui-monospace, monospace">memory-bound</text>
          <text x={(sx(ridge) + W - R) / 2} y={H - B - 10} textAnchor="middle" fontSize="12" fill={C.math} fontFamily="ui-monospace, monospace">compute-bound</text>
          <text x={sx(ridge) + 5} y={sy(g.flops) + 18} fontSize="11" fill={C.ink} fontFamily="ui-monospace, monospace">ridge ≈ {Math.round(ridge)}</text>
          <motion.path d={`${roof} L ${sx(XMAX)} ${H - B} L ${sx(XMIN)} ${H - B} Z`} fill="url(#roofFill)" initial={false} animate={{ d: `${roof} L ${sx(XMAX)} ${H - B} L ${sx(XMIN)} ${H - B} Z` }} />
          <defs>
            <linearGradient id="roofFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={C.weight} stopOpacity="0.18" />
              <stop offset="100%" stopColor={C.weight} stopOpacity="0" />
            </linearGradient>
          </defs>
          <motion.path initial={false} animate={{ d: roof }} fill="none" stroke={C.ink} strokeWidth={2} />
          <text x={W - R - 4} y={sy(g.flops) - 8} textAnchor="end" fontSize="11" fill={C.ink} fontFamily="ui-monospace, monospace">peak {g.flops / 1e12} TFLOPS</text>
          <text x={sx(3)} y={sy(att(3)) - 10} fontSize="11" fill={C.ink} fontFamily="ui-monospace, monospace" transform={`rotate(-27 ${sx(3)} ${sy(att(3)) - 10})`}>{g.bw / 1e12} TB/s</text>

          {points.map((p) => (
            <motion.g key={p.name} initial={false} animate={{ x: sx(Math.min(Math.max(p.i, XMIN), XMAX)), y: sy(att(p.i)) }} transition={{ type: "spring", stiffness: 110, damping: 16 }}>
              <circle r={14} fill={p.color} fillOpacity={0.18} />
              <circle r={6} fill={p.color} />
              <text x={10} y={22} fontSize="12" fill={p.color} fontFamily="ui-monospace, monospace">{p.name}</text>
            </motion.g>
          ))}
          {hover && (() => {
            const hx = Math.min(Math.max(hover.x, XMIN), XMAX);
            const hy = att(hx);
            const X0 = sx(hx), Y0 = sy(hy);
            const right = X0 < (L + W - R) / 2;
            const fx = hx >= 100 ? Math.round(hx).toLocaleString() : hx.toFixed(hx < 10 ? 2 : 1);
            const fy = hy / 1e12 >= 100 ? Math.round(hy / 1e12).toString() : (hy / 1e12).toFixed(hy / 1e12 < 10 ? 2 : 1);
            return (
              <g pointerEvents="none">
                <line x1={X0} x2={X0} y1={T} y2={H - B} stroke="#fff" strokeOpacity={0.35} strokeDasharray="3 3" />
                <line x1={L} x2={X0} y1={Y0} y2={Y0} stroke="#fff" strokeOpacity={0.35} strokeDasharray="3 3" />
                <circle cx={X0} cy={Y0} r={4} fill="#fff" />
                {(() => {
                  const bw = g.bw / 1e12, pk = g.flops / 1e12;
                  const lines: { t: string; c?: string }[] = [];
                  if (hover.name === "prefill") {
                    lines.push({ t: `x = 2 × ${m.params / 1e9}B × ${prompt.toLocaleString()} tokens`, c: C.math });
                    lines.push({ t: `    / ${size(wBytes)} weights = ${fx}`, c: C.math });
                  } else if (hover.name === "decode") {
                    lines.push({ t: `x = 2 × ${m.params / 1e9}B × ${batch} user${batch > 1 ? "s" : ""}`, c: C.q });
                    lines.push({ t: `    / (${size(wBytes)} + ${size(kvRead)} KV) = ${fx}`, c: C.q });
                  } else {
                    lines.push({ t: `x = ${fx} FLOPs per byte` });
                  }
                  lines.push({ t: `y = min(${pk}, ${bw} TB/s × x)` });
                  lines.push({ t: `  = min(${pk}, ${(bw * hx).toFixed(hx * bw < 10 ? 2 : 1)}) = ${fy} TFLOPS`, c: "#fff" });
                  if (hover.name) lines.push({ t: `${hover.name}: ${bound(hx)}`, c: C.ink });
                  const bw2 = 250, bh = 12 + lines.length * 15;
                  const bx = right ? X0 + 10 : X0 - 10 - bw2;
                  const by = Math.min(Math.max(T + 2, Y0 - bh - 8), H - B - bh - 2);
                  return (
                    <g transform={`translate(${bx}, ${by})`}>
                      <rect width={bw2} height={bh} rx={6} fill="#0b0d12" fillOpacity={0.95} stroke="rgba(255,255,255,0.2)" />
                      {lines.map((l, i) => (
                        <text key={i} x={8} y={16 + i * 15} fontSize="10.5" fill={l.c ?? "rgba(255,255,255,0.75)"} fontFamily="ui-monospace, monospace" xmlSpace="preserve">{l.t}</text>
                      ))}
                    </g>
                  );
                })()}
              </g>
            );
          })()}
        </svg>

        <div className="space-y-4">
          <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3 text-[12.5px] leading-relaxed text-white/70 space-y-1.5">
            <p>
              <span style={{ color: C.math }}>● prefill</span>: x = prompt tokens = <span className="font-mono text-white">{Math.round(preI).toLocaleString()}</span>{" "}
              FLOPs per byte, because every weight read is used by every prompt token. <span className="text-white">{bound(preI)}</span>.
            </p>
            <p>
              <span style={{ color: C.q }}>● decode</span>: x = 2 × params × batch ÷ (weight + KV bytes read) ={" "}
              <span className="font-mono text-white">{decI.toFixed(1)}</span>. Moves right with a bigger batch, left with a longer context.{" "}
              <span className="text-white">{bound(decI)}</span>.
            </p>
            <p className="text-white/50">Left of the dashed line ({Math.round(ridge)} FLOPs per byte on the {g.label}) the GPU waits for memory. Right of it, the math units are the limit.</p>
          </div>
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
          { k: "first token", v: ms(pre), c: C.math, sub: `slower of: read weights ${ms(preMem)}, math for ${prompt.toLocaleString()} tokens ${ms(preMath)}` },
          { k: "each next token", v: ms(dec), c: C.q, sub: `slower of: read weights + cache ${ms(decMemW + decMemKV)}, math ${ms(decMath)}` },
          { k: "throughput", v: `${Math.round(batch / dec).toLocaleString()} tok/s`, c: C.ink, sub: `${batch} token${batch > 1 ? "s" : ""} per decode step` },
          { k: "KV cache", v: size(kvTotal), c: C.kv, sub: `${(prompt + output).toLocaleString()} tokens × ${batch} user${batch > 1 ? "s" : ""}` },
        ].map((s) => (
          <div key={s.k} className="rounded-xl bg-white/[0.04] border border-white/10 p-3">
            <div className="text-[11px] uppercase tracking-wider text-white/45">{s.k}</div>
            <div className="font-mono text-lg mt-0.5" style={{ color: s.c }}>{s.v}</div>
            {s.sub && <div className="mt-1 text-[11px] leading-snug text-white/45">{s.sub}</div>}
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
