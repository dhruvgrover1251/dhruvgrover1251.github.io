"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { C, Figure, Pill } from "../components/kit";

// Toy model: d = 4, one head, d_k = 2. Prompt "I love cats", then token 4.
const TOKENS = ["I", "love", "cats", "tok₄"];
const X = [[1, 0, 1, 0], [0, 1, 0, 1], [1, 1, 0, 0], [1, 0, 0, 0]];
const W_Q = [[1, 0], [0, 1], [1, 0], [0, 1]];
const W_K = [[0, 1], [1, 0], [0, 1], [1, 0]];
const W_V = [[1, 0], [0, 1], [0, 0], [0, 0]];

const mul = (x: number[], W: number[][]) => [0, 1].map((c) => x.reduce((s, xi, r) => s + xi * W[r][c], 0));
const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1];
const f = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2));
const Q = X.map((x) => mul(x, W_Q));
const K = X.map((x) => mul(x, W_K));
const V = X.map((x) => mul(x, W_V));

// ---- a small 2D plane, 3b1b style ----
const S = 230, U = 72, OX = 34, OY = S - 34;
const px = (v: number[]) => [OX + v[0] * U, OY - v[1] * U];

function Arrow({ from = [0, 0], to, color, width = 2.5, opacity = 1, dashed = false, label, labelLeft = false }: { from?: number[]; to: number[]; color: string; width?: number; opacity?: number; dashed?: boolean; label?: string; labelLeft?: boolean }) {
  const [x1, y1] = px(from), [x2, y2] = px(to);
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const h = Math.min(10, len * 0.4);
  const bx = x2 - h * Math.cos(ang), by = y2 - h * Math.sin(ang);
  const head = `${x2},${y2} ${bx - (h / 2) * Math.sin(ang)},${by + (h / 2) * Math.cos(ang)} ${bx + (h / 2) * Math.sin(ang)},${by - (h / 2) * Math.cos(ang)}`;
  return (
    <motion.g initial={false} animate={{ opacity }} transition={{ duration: 0.4 }}>
      <motion.line initial={false} animate={{ x1, y1, x2: bx, y2: by }} transition={{ type: "spring", stiffness: 120, damping: 18 }}
        stroke={color} strokeWidth={width} strokeLinecap="round" strokeDasharray={dashed ? "4 4" : undefined} />
      {len > 2 && <motion.polygon initial={false} animate={{ points: head }} transition={{ type: "spring", stiffness: 120, damping: 18 }} fill={color} />}
      {label && <motion.text initial={false} animate={{ x: labelLeft ? x2 - 8 : x2 + 6, y: labelLeft ? y2 + 16 : y2 - 6 }} textAnchor={labelLeft ? "end" : "start"} fontSize="12" fill={color} fontFamily="ui-monospace, monospace">{label}</motion.text>}
    </motion.g>
  );
}

function Plane({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.14em] text-white/45 mb-2">{title}</p>
      <svg viewBox={`0 0 ${S + 56} ${S}`} className="w-full h-auto">
        {[-0, 1, 2].map((g) => (
          <g key={g}>
            <line x1={OX + g * U} y1={8} x2={OX + g * U} y2={S - 8} stroke={C.grid} strokeWidth={g === 0 ? 1.4 : 1} />
            <line x1={8} y1={OY - g * U} x2={S - 8} y2={OY - g * U} stroke={C.grid} strokeWidth={g === 0 ? 1.4 : 1} />
          </g>
        ))}
        {[1, 2].map((g) => (
          <g key={`t${g}`} fontSize="10" fill={C.dim} fontFamily="ui-monospace, monospace">
            <text x={OX + g * U - 3} y={OY + 14}>{g}</text>
            <text x={OX - 14} y={OY - g * U + 4}>{g}</text>
          </g>
        ))}
        {children}
      </svg>
    </div>
  );
}

export default function AttentionFig() {
  const [mode, setMode] = useState<"prefill" | "decode">("prefill");
  const [causal, setCausal] = useState(true);
  const [qi, setQi] = useState(1);
  const [kj, setKj] = useState(0);

  const rows = mode === "prefill" ? [0, 1, 2] : [3];
  const cols = mode === "prefill" ? [0, 1, 2] : [0, 1, 2, 3];
  const masked = (i: number, j: number) => mode === "prefill" && causal && j > i;

  const table = useMemo(() => {
    const out: Record<number, { score: number[]; w: number[]; o: number[] }> = {};
    rows.forEach((i) => {
      const score = cols.map((j) => dot(Q[i], K[j]) / Math.SQRT2);
      const e = cols.map((j, c) => (masked(i, j) ? 0 : Math.exp(score[c])));
      const sum = e.reduce((a, b) => a + b, 0);
      const w = e.map((x) => x / sum);
      const o = [0, 1].map((d) => cols.reduce((s, j, c) => s + w[c] * V[j][d], 0));
      out[i] = { score, w, o };
    });
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, causal]);

  const row = table[qi];
  const c = cols.indexOf(kj);

  // tip-to-tail chain of a_j · v_j
  let tail = [0, 0];
  const chain = cols.map((j, idx) => {
    const seg = [row.w[idx] * V[j][0], row.w[idx] * V[j][1]];
    const from = tail;
    tail = [tail[0] + seg[0], tail[1] + seg[1]];
    return { j, from, to: tail, w: row.w[idx] };
  });

  const go = (m: "prefill" | "decode") => {
    setMode(m);
    if (m === "decode") { setQi(3); setKj(1); } else { setQi(1); setKj(0); }
  };

  return (
    <Figure caption={<>Left: the <span style={{ color: "#2f6fe0" }}>query</span> and every <span style={{ color: "#c27803" }}>key</span>. A key that points the same way as the query gets a high score. Middle: the output is the <span style={{ color: "#16924f" }}>values</span> scaled by their weights and added tip to tail. Right: the full weight matrix. Tap or click a row to pick a query, and a cell to see its arithmetic.</>}>
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <Pill active={mode === "prefill"} onClick={() => go("prefill")}>Prefill &ldquo;I love cats&rdquo;</Pill>
        <Pill active={mode === "decode"} onClick={() => go("decode")}>Decode token 4</Pill>
        {mode === "prefill" && (
          <span className="ml-auto"><Pill active={causal} onClick={() => setCausal(!causal)}>Causal mask {causal ? "on" : "off"}</Pill></span>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-[1fr_1fr_1.25fr] gap-5 items-start">
        <Plane title={`scores for q${qi + 1}`}>
          {cols.map((j, idx) => (
            <Arrow key={`k${j}`} to={K[j]} color={C.k} width={j === kj ? 3 : 2} opacity={masked(qi, j) ? 0.18 : 0.95} dashed={masked(qi, j)}
              label={masked(qi, j) ? `k${j + 1}` : `k${j + 1}·q=${f(dot(Q[qi], K[j]))}`} />
          ))}
          <Arrow to={Q[qi]} color={C.q} width={3.5} label={`q${qi + 1}`} labelLeft />
        </Plane>

        <Plane title={`output o${qi + 1} = Σ a·v`}>
          {cols.map((j) => <Arrow key={`v${j}`} to={V[j]} color={C.v} width={1.5} opacity={masked(qi, j) ? 0.1 : 0.3} />)}
          {chain.map((s) => s.w > 0.005 && <Arrow key={`c${s.j}`} from={s.from} to={s.to} color={C.v} width={3} opacity={1} />)}
          <Arrow to={row.o} color={C.out} width={3.5} label={`o${qi + 1}`} />
        </Plane>

        <div className="col-span-2 lg:col-span-1">
          <p className="text-[11px] uppercase tracking-[0.14em] text-white/45 mb-2">weights a = softmax(q·k / √2)</p>
          <div className="inline-grid gap-1.5" style={{ gridTemplateColumns: `auto repeat(${cols.length}, minmax(0,1fr))` }}>
            <span />
            {cols.map((j) => <span key={j} className="text-center text-xs font-mono" style={{ color: C.k }}>k{j + 1}</span>)}
            {rows.map((i) => (
              <div key={i} className="contents">
                <button onClick={() => { setQi(i); if (masked(i, kj)) setKj(0); }} className="pr-2 text-xs font-mono text-right" style={{ color: i === qi ? C.q : "rgba(255,255,255,0.4)" }}>
                  q{i + 1} <span className="text-white/40">{TOKENS[i]}</span>
                </button>
                {cols.map((j, idx) => {
                  const m = masked(i, j);
                  const w = table[i].w[idx];
                  const on = i === qi && j === kj;
                  return (
                    <button key={j} onClick={() => { setQi(i); setKj(j); }}
                      className={`h-11 min-w-[3.2rem] rounded-lg text-[13px] font-mono transition-all ${on ? "ring-2 ring-white" : "hover:ring-1 hover:ring-white/40"} ${i === qi ? "" : "opacity-60"}`}
                      style={{ background: m ? "repeating-linear-gradient(45deg,#1b1e25 0 6px,#22252d 6px 12px)" : `rgba(91,156,245,${0.1 + w * 0.75})`, color: m ? C.dim : "#fff" }}
                    >{m ? "−∞" : f(w)}</button>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="mt-5 rounded-xl bg-white/[0.04] border border-white/10 p-4 font-mono text-[13px] leading-7">
            {masked(qi, kj) ? (
              <>
                <span style={{ color: C.k }}>{TOKENS[kj]}</span> comes after <span style={{ color: C.q }}>{TOKENS[qi]}</span>, so the mask adds −∞ to this score.
                <br />softmax turns e<sup>−∞</sup> into 0: no weight at all.
              </>
            ) : (
              <>
                <span style={{ color: C.q }}>q{qi + 1}</span>·<span style={{ color: C.k }}>k{kj + 1}</span> = [{Q[qi].join(", ")}]·[{K[kj].join(", ")}] = {f(dot(Q[qi], K[kj]))}
                <br />÷ √2 → score {f(row.score[c])}
                <br />e<sup>{f(row.score[c])}</sup> ÷ Σ e<sup>row</sup> → weight <span className="text-white">{f(row.w[c])}</span>
              </>
            )}
            <div className="mt-2 pt-2 border-t border-white/10 text-white/80">
              <span style={{ color: C.out }}>o{qi + 1}</span> = [{row.o.map(f).join(", ")}]
            </div>
          </div>
        </div>
      </div>

      <p className="mt-5 text-[15px] leading-relaxed text-white/75">
        {mode === "decode"
          ? "Token 4 brings a new query, key and value. Its k and v join the cache. The old queries never show up here."
          : causal
            ? "Decoder: \"I\" only sees itself, \"love\" sees two tokens, \"cats\" sees all three. All three rows come from one matrix multiply."
            : "Encoder (BERT style): no mask, so \"I\" now looks at \"love\" and \"cats\" too, and its output moves."}
      </p>
    </Figure>
  );
}
