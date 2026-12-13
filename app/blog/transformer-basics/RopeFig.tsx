"use client";

import { useState } from "react";
import { C, Figure, Pill } from "../components/kit";
import { Grid, Vec, usePlane } from "../components/plane";

// One 2D pair of a query and a key, rotated by position × θ.
// Real RoPE does this for d/2 pairs, each with its own θ.
const THETA = 0.35;
const Q0 = [1.7, 0.3];
const K0 = [1.4, 1.0];
const rot = (v: number[], a: number) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)];
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1];

function Slider({ label, value, onChange, color }: { label: string; value: number; onChange: (v: number) => void; color: string }) {
  return (
    <label className="block">
      <div className="flex justify-between text-[13px] mb-1">
        <span style={{ color }}>{label}</span>
        <span className="font-mono text-white">{value}</span>
      </div>
      <input type="range" min={0} max={15} step={1} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[#5b9cf5]" />
    </label>
  );
}

export default function RopeFig() {
  const plane = usePlane(300, 2.2);
  const [m, setM] = useState(5);
  const [n, setN] = useState(2);
  const q = rot(Q0, m * THETA);
  const k = rot(K0, n * THETA);
  const score = dot(q, k);

  return (
    <Figure caption={<>RoPE rotates the <span style={{ color: "#2f6fe0" }}>query</span> by its position <i>m</i> times an angle θ, and the <span style={{ color: "#c27803" }}>key</span> by its position <i>n</i> times θ. The dashed arrows are the vectors before rotation. Shift both positions by the same amount and the score stays put: it only depends on <i>m − n</i>.</>}>
      <div className="grid md:grid-cols-2 gap-6 items-center">
        <svg viewBox={`0 0 ${plane.size} ${plane.size}`} className="w-full max-w-[380px] mx-auto h-auto">
          <Grid plane={plane} />
          <Vec plane={plane} to={Q0} color={C.q} width={1.5} opacity={0.3} dashed />
          <Vec plane={plane} to={K0} color={C.k} width={1.5} opacity={0.3} dashed />
          <Vec plane={plane} to={k} color={C.k} width={3.2} label={`k at ${n}`} />
          <Vec plane={plane} to={q} color={C.q} width={3.2} label={`q at ${m}`} />
        </svg>

        <div className="space-y-5">
          <Slider label="query position m" value={m} onChange={setM} color={C.q} />
          <Slider label="key position n" value={n} onChange={setN} color={C.k} />
          <div className="flex flex-wrap gap-2">
            <Pill active={false} onClick={() => { if (m < 15 && n < 15) { setM(m + 1); setN(n + 1); } }}>Shift both +1</Pill>
            <Pill active={false} onClick={() => { if (m > 0 && n > 0) { setM(m - 1); setN(n - 1); } }}>Shift both −1</Pill>
          </div>
          <div className="rounded-xl bg-white/[0.04] border border-white/10 p-4 font-mono text-[14px] leading-7">
            <div>m − n = <span className="text-white">{m - n}</span></div>
            <div><span style={{ color: C.q }}>q</span>·<span style={{ color: C.k }}>k</span> = <span className="text-white text-lg">{score.toFixed(3)}</span></div>
          </div>
        </div>
      </div>
    </Figure>
  );
}
