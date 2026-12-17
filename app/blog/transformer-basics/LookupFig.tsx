"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { C, Figure } from "../components/kit";
import { Grid, Vec, usePlane, useDrag, type Vec2 } from "../components/plane";

// Four tokens. Each has a key (used for matching) and a value (what it hands over).
// Values are drawn as colors (3 numbers) so you can see the mix.
const ITEMS = [
  { tok: "cat", k: [1.9, 0.5], rgb: [240, 170, 60] },
  { tok: "sat", k: [0.3, 1.9], rgb: [80, 200, 140] },
  { tok: "mat", k: [-1.7, 0.9], rgb: [90, 150, 245] },
  { tok: "the", k: [-0.6, -1.8], rgb: [230, 100, 160] },
];
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1];
const rgb = (c: number[]) => `rgb(${c.map((x) => Math.round(x)).join(",")})`;

export default function LookupFig() {
  const plane = usePlane(320, 2.6);
  const [q, setQ] = useState<Vec2>([1.3, 0.9]);
  const [scale, setScale] = useState(Math.round(10 / Math.SQRT2) / 10);
  const { ref, handlers } = useDrag(plane, setQ);

  const scores = ITEMS.map((it) => scale * dot(q, it.k));
  const mx = Math.max(...scores);
  const ex = scores.map((s) => Math.exp(s - mx));
  const sum = ex.reduce((a, b) => a + b, 0);
  const w = ex.map((e) => e / sum);
  const out = [0, 1, 2].map((c) => ITEMS.reduce((s, it, j) => s + w[j] * it.rgb[c], 0));
  const top = w.indexOf(Math.max(...w));
  const [qx, qy] = plane.px(q);

  return (
    <Figure caption={<>Drag the <span style={{ color: "#2f6fe0" }}>query</span>. Each <span style={{ color: "#c27803" }}>key</span> gets a score from its dot product with the query. The scores are multiplied by the scale, then softmax turns them into weights that add up to 1 (the bars). The output is the values mixed by those weights. The vectors here have d<sub>k</sub> = 2 numbers so they fit on a page, and each value is a color so you can see the mix. In Llama-2-7B they have 128. Move the scale slider to see why the scaling matters.</>}>
      <div className="grid md:grid-cols-2 gap-6 items-center">
        <div>
        <svg ref={ref} {...handlers} viewBox={`0 0 ${plane.size} ${plane.size}`} className="w-full max-w-[420px] mx-auto h-auto touch-none cursor-crosshair select-none">
          <Grid plane={plane} />
          {ITEMS.map((it, j) => {
            const [x, y] = plane.px(it.k);
            return (
              <g key={it.tok}>
                <Vec plane={plane} to={it.k} color={C.k} width={2 + w[j] * 3} opacity={0.45 + w[j] * 0.55} animate={false} />
                <circle cx={x} cy={y} r={7 + w[j] * 6} fill={rgb(it.rgb)} stroke="#111318" strokeWidth={2} />
                <text x={x + (it.k[0] >= 0 ? 14 : -14)} y={y + 4} textAnchor={it.k[0] >= 0 ? "start" : "end"} fontSize="13" fill={C.ink} fontFamily="Georgia, serif">{it.tok}</text>
              </g>
            );
          })}
          <Vec plane={plane} to={q} color={C.q} width={3.5} animate={false} />
          <circle cx={qx} cy={qy} r={11} fill={C.q} fillOpacity={0.25} stroke={C.q} strokeWidth={2} className="cursor-grab" />
          <text x={q[0] > 0.6 ? qx - 14 : qx + 14} y={qy - 14} textAnchor={q[0] > 0.6 ? "end" : "start"} fontSize="13" fill={C.q} fontFamily="ui-monospace, monospace">q (drag me)</text>
        </svg>
          <p className="mt-3 text-center text-[13px] text-white/60">
            Arrow = the word&apos;s <span style={{ color: C.k }}>key</span>, used for matching. Dot color = its{" "}
            <span style={{ color: C.v }}>value</span>, what it hands over.
          </p>
        </div>

        <div>
          <div className="flex items-center gap-5 mb-6">
            <motion.div className="w-20 h-20 rounded-2xl shrink-0 shadow-[0_0_40px_-6px_rgba(255,255,255,0.25)]" style={{ backgroundColor: rgb(out) }} initial={false} animate={{ backgroundColor: rgb(out) }} transition={{ duration: 0.15 }} />
            <div>
              <p className="text-[11px] uppercase tracking-[0.14em] text-white/45">output = Σ weight × value</p>
              <p className="text-[15px] text-white/80 mt-1">Mostly <span style={{ color: rgb(ITEMS[top].rgb) }}>{ITEMS[top].tok}</span> ({Math.round(w[top] * 100)}%)</p>
            </div>
          </div>

          <p className="font-mono text-[13px] text-white/70 mb-3">
            weight = softmax(<span style={{ color: C.q }}>q</span>·<span style={{ color: C.k }}>k</span> × {scale.toFixed(1)})
          </p>
          <div className="grid grid-cols-[2.75rem_3.25rem_2.75rem_1fr_2.5rem] gap-2 text-[11px] uppercase tracking-[0.1em] text-white/40 mb-1.5">
            <span>token</span><span style={{ color: C.v }}>value</span><span>q·k</span><span>softmax weight</span><span className="text-right">w</span>
          </div>
          <div className="space-y-2.5 font-mono text-[13px]">
            {ITEMS.map((it, j) => (
              <div key={it.tok} className="grid grid-cols-[2.75rem_3.25rem_2.75rem_1fr_2.5rem] items-center gap-2">
                <span style={{ color: rgb(it.rgb) }}>{it.tok}</span>
                <span className="w-5 h-5 rounded-md border border-white/20" style={{ background: rgb(it.rgb) }} title={`value = (${it.rgb.join(", ")})`} />
                <span className="text-white/50">{dot(q, it.k).toFixed(1)}</span>
                <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${w[j] * 100}%`, background: rgb(it.rgb) }} />
                </div>
                <span className="text-right text-white">{w[j].toFixed(2)}</span>
              </div>
            ))}
          </div>

          <label className="block mt-6">
            <div className="flex justify-between text-[13px] mb-1">
              <span className="text-white/55">Scale. Real models use 1/√d<sub>k</sub>. Here d<sub>k</sub> = 2, so 1/√2 ≈ 0.7</span>
              <span className="font-mono text-white">× {scale.toFixed(1)}</span>
            </div>
            <input type="range" min={0.1} max={5} step={0.1} value={scale} onChange={(e) => setScale(Number(e.target.value))} className="w-full accent-[#5b9cf5]" />
          </label>
          <p className="mt-3 text-[14px] leading-relaxed text-white/65 min-h-[4.5rem]">
            {scale >= 3
              ? "Big scores: softmax puts almost all the weight on one key. That's close to an exact dictionary lookup, and the other keys get almost no gradient during training."
              : scale <= 0.4
                ? "Tiny scores: every key gets about the same weight, and the output turns into a plain average."
                : "Moderate scores: the closest key wins, but the others still contribute."}
          </p>
        </div>
      </div>
    </Figure>
  );
}
