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
      <p className="text-[12px] font-mono text-white/50 mb-2">{title}</p>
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

function Step({ n, title, note, children }: { n: number; title: string; note: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
      <p className="text-[13px] font-semibold text-white mb-1"><span className="text-white/40 mr-1.5">{n}</span>{title}</p>
      <p className="text-[12.5px] leading-relaxed text-white/55 mb-3">{note}</p>
      {children}
    </div>
  );
}

export default function AttentionFig() {
  const [mode, setMode] = useState<"prefill" | "decode">("prefill");
  const [causal, setCausal] = useState(true);
  const [qi, setQi] = useState(1);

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
  const name = (j: number) => (j === 3 ? "token 4" : `“${TOKENS[j]}”`);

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
    setQi(m === "decode" ? 3 : 1);
  };

  return (
    <Figure caption={<>Attention for one token, in three steps. Pick the token at the top. Step 1 compares its <span style={{ color: "#2f6fe0" }}>query</span> with every <span style={{ color: "#c27803" }}>key</span>, step 2 turns those scores into weights, and step 3 adds up the <span style={{ color: "#16924f" }}>values</span> using the weights. The numbers are the ones in the table above.</>}>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Pill active={mode === "prefill"} onClick={() => go("prefill")}>Prefill &ldquo;I love cats&rdquo;</Pill>
        <Pill active={mode === "decode"} onClick={() => go("decode")}>Decode token 4</Pill>
        {mode === "prefill" && (
          <Pill active={causal} onClick={() => setCausal(!causal)}>Causal mask {causal ? "on" : "off"}</Pill>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <span className="text-[13px] text-white/55 mr-1">Output for:</span>
        {rows.map((i) => (
          <Pill key={i} active={qi === i} onClick={() => setQi(i)}>{name(i)}</Pill>
        ))}
      </div>

      <div className="grid md:grid-cols-3 gap-4 items-start">
        <Step n={1} title="Score: q · k" note={<>Dot product of {name(qi)}&apos;s query with each key, divided by √2. A key pointing the same way as the query scores high.</>}>
          <Plane title={`q${qi + 1} = [${Q[qi].join(", ")}] and the keys`}>
            {cols.map((j) => (
              <Arrow key={`k${j}`} to={K[j]} color={C.k} width={2} opacity={masked(qi, j) ? 0.18 : 0.95} dashed={masked(qi, j)} label={`k${j + 1}`} />
            ))}
            <Arrow to={Q[qi]} color={C.q} width={3.5} label={`q${qi + 1}`} labelLeft />
          </Plane>
          <p className="mt-3 text-[11px] text-white/45">One score per pair (all at once is shown below):</p>
          <div className="mt-1 space-y-1 font-mono text-[12px]">
            {cols.map((j, idx) => (
              <p key={j} className={masked(qi, j) ? "text-white/35" : "text-white/80"}>
                <span className="text-white">{TOKENS[qi] === "tok₄" ? "tok4" : TOKENS[qi]} → {j === 3 ? "tok4" : TOKENS[j]}</span>:{" "}
                {masked(qi, j) ? <>{TOKENS[j]} comes later, masked → −∞</> : <><span style={{ color: C.q }}>q{qi + 1}</span>·<span style={{ color: C.k }}>k{j + 1}</span> = [{Q[qi].join(",")}]·[{K[j].join(",")}] = {f(dot(Q[qi], K[j]))} ÷ √2 = <span className="text-white">{f(row.score[idx])}</span></>}
              </p>
            ))}
          </div>
        </Step>

        <Step n={2} title="Weights: softmax" note={<>Softmax turns the scores into weights between 0 and 1 that add up to 1. A masked key gets exactly 0.</>}>
          <div className="space-y-2.5 font-mono text-[12.5px]">
            {cols.map((j, idx) => (
              <div key={j} className="grid grid-cols-[4.5rem_1fr_2.6rem] items-center gap-2">
                <span className={masked(qi, j) ? "text-white/35" : "text-white/80"}>→ {j === 3 ? "tok4" : TOKENS[j]}</span>
                <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                  <motion.div className="h-full rounded-full" style={{ background: C.q }} initial={false} animate={{ width: `${row.w[idx] * 100}%` }} />
                </div>
                <span className="text-right text-white">{f(row.w[idx])}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 font-mono text-[11.5px] leading-relaxed text-white/45">
            weight = e<sup>score</sup> ÷ (sum of e<sup>score</sup> over the unmasked keys)
          </p>
          {mode === "prefill" && (
            <div className="mt-4">
              <p className="text-[11px] uppercase tracking-[0.1em] text-white/40 mb-1.5">All three tokens at once</p>
              <div className="inline-grid gap-1" style={{ gridTemplateColumns: `auto repeat(${cols.length}, 2.6rem)` }}>
                <span />
                {cols.map((j) => <span key={j} className="text-center text-[11px] font-mono text-white/60">{TOKENS[j]}</span>)}
                {rows.map((i) => (
                  <div key={i} className="contents">
                    <button onClick={() => setQi(i)} className="pr-2 text-[11px] font-mono text-right" style={{ color: i === qi ? C.q : "rgba(255,255,255,0.4)" }}>{TOKENS[i]}</button>
                    {cols.map((j, idx) => {
                      const m = masked(i, j);
                      const w = table[i].w[idx];
                      return (
                        <button key={j} onClick={() => setQi(i)}
                          className={`h-8 rounded-md text-[11px] font-mono ${i === qi ? "ring-1 ring-white/60" : "opacity-55"}`}
                          style={{ background: m ? "repeating-linear-gradient(45deg,#1b1e25 0 5px,#22252d 5px 10px)" : `rgba(91,156,245,${0.1 + w * 0.75})`, color: m ? C.dim : "#fff" }}
                        >{m ? "0" : f(w)}</button>
                      );
                    })}
                  </div>
                ))}
              </div>
              <p className="mt-1.5 text-[11.5px] text-white/45">Row = the token doing the looking, column = the token it looks at. Striped cells are masked.</p>
            </div>
          )}
        </Step>

        <Step n={3} title="Output: Σ weight × value" note={<>Each value is shrunk by its weight, and the pieces are added tip to tail. The white arrow is the result.</>}>
          <Plane title={`o${qi + 1} = [${row.o.map(f).join(", ")}]`}>
            {cols.map((j) => <Arrow key={`v${j}`} to={V[j]} color={C.v} width={1.5} opacity={masked(qi, j) ? 0.1 : 0.35} dashed label={masked(qi, j) ? undefined : `v${j + 1}`} />)}
            {chain.map((s) => s.w > 0.005 && <Arrow key={`c${s.j}`} from={s.from} to={s.to} color={C.v} width={3} opacity={1} />)}
            <Arrow to={row.o} color={C.out} width={3.5} label={`o${qi + 1}`} labelLeft />
          </Plane>
          <p className="mt-3 font-mono text-[12px] leading-6 text-white/80">
            o{qi + 1} ={" "}
            {cols.map((j, idx) => (
              <span key={j} className={masked(qi, j) ? "text-white/30" : ""}>
                {idx > 0 && " + "}{f(row.w[idx])}·<span style={{ color: C.v }}>[{V[j].join(",")}]</span>
              </span>
            ))}
            <br />= <span className="text-white">[{row.o.map(f).join(", ")}]</span>
          </p>
        </Step>
      </div>

        <div className="mt-4 rounded-2xl border border-white/10 bg-black/25 p-4 font-mono text-[12.5px] leading-6 text-white/80">
          <p className="font-sans text-[13px] font-semibold text-white mb-1">Step 1 as one matrix multiply</p>
          <p className="text-white/45 text-[11px] mb-1.5">
            {rows.length > 1 ? "every query and every key in one multiply" : "the one new query against every key"}: Q ({rows.length} × 2) · Kᵀ (2 × {cols.length}) = scores ({rows.length} × {cols.length})
          </p>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <div className="shrink-0">
              <div className="h-[14px]" />
              <div className="grid gap-1 items-center" style={{ gridTemplateColumns: "1.5rem repeat(2, 1.75rem)" }}>
                {rows.map((i) => (
                  <div key={i} className="contents">
                    <button onClick={() => setQi(i)} className="text-[10px] text-right pr-1" style={{ color: i === qi ? C.q : "rgba(255,255,255,0.35)" }}>q{i + 1}</button>
                    {Q[i].map((x, r) => (
                      <span key={r} className="w-7 h-7 grid place-items-center rounded transition-opacity"
                        style={{ background: `${C.q}33`, color: C.q, opacity: i === qi ? 1 : 0.4 }}>{x}</span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
            <span className="text-white/50">·</span>
            <div className="shrink-0 grid gap-1" style={{ gridTemplateColumns: `repeat(${cols.length}, 1.75rem)` }}>
              {cols.map((j) => <span key={`h${j}`} className="text-center text-[10px] h-[14px]" style={{ color: C.k }}>k{j + 1}</span>)}
              {[0, 1].map((r) => cols.map((j) => (
                <span key={`${r}${j}`} className="w-7 h-7 grid place-items-center rounded" style={{ background: `${C.k}26`, color: C.k }}>{K[j][r]}</span>
              )))}
            </div>
            <span className="text-white/50">=</span>
            <div className="shrink-0">
              <div className="grid gap-1 h-[14px]" style={{ gridTemplateColumns: `repeat(${cols.length}, 1.75rem)` }}>
                  {cols.map((j) => <span key={j} className="text-center text-[10px] text-white/55 truncate">{j === 3 ? "tok4" : TOKENS[j]}</span>)}
                </div>
              <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cols.length}, 1.75rem)` }}>
                {rows.map((i) => cols.map((j) => {
                  const m = masked(i, j);
                  return (
                    <button key={`${i}${j}`} onClick={() => setQi(i)} className="w-7 h-7 grid place-items-center rounded transition-opacity"
                      style={{
                        background: m ? "repeating-linear-gradient(45deg,#1b1e25 0 4px,#262a33 4px 8px)" : "rgba(255,255,255,0.12)",
                        color: m ? C.dim : "#fff", opacity: i === qi ? 1 : 0.4,
                      }}>{f(dot(Q[i], K[j]))}</button>
                  );
                }))}
              </div>
            </div>
          </div>
          <p className="mt-1 text-[11px] text-white/45">
            K holds one key per row. Kᵀ (K transposed) turns each key into a column, so a row of Q times a column of Kᵀ is exactly one q·k.
            In the result, row i is token i doing the looking and column j is the token it looks at. Striped cells will be masked. The highlighted row is q{qi + 1}:
          </p>
          <div className="mt-1.5 text-[11px] leading-5 text-white/55">
            {cols.map((j) => (
              <p key={j}>q{qi + 1}·k{j + 1} ({name(qi)} → {name(j)}) = {Q[qi][0]}·{K[j][0]} + {Q[qi][1]}·{K[j][1]} = {f(dot(Q[qi], K[j]))}</p>
            ))}
          </div>
          <p>= [{cols.map((j) => f(dot(Q[qi], K[j]))).join(", ")}] ÷ √2 = [{cols.map((j, idx) => f(row.score[idx])).join(", ")}]</p>
          {cols.some((j) => masked(qi, j)) && (
            <p>+ mask → [{cols.map((j, idx) => (masked(qi, j) ? "−∞" : f(row.score[idx]))).join(", ")}]</p>
          )}
        </div>
      <p className="mt-5 text-[15px] leading-relaxed text-white/75">
        {mode === "decode"
          ? "Decode: token 4 brings a new query, key and value. Its query is scored against all four keys, the three cached ones plus its own. The old queries aren't needed."
          : causal
            ? "Decoder: “I” only sees itself, “love” sees two tokens, “cats” sees all three. All three rows come from one matrix multiply."
            : "Encoder (BERT style): no mask, so “I” now looks at “love” and “cats” too, and its output moves."}
      </p>
    </Figure>
  );
}
