"use client";

import { useState } from "react";
import { C, Figure } from "../components/kit";

// The real run: prompt "the cat" (7 characters), then the trained model's first 12 greedy characters.
const PROMPT = "the cat";
const TEXT = "the cat sat by the ";
const P0 = PROMPT.length;          // 7
const PASSES = TEXT.length - P0;   // 12 forward passes, one new character each
const LAYERS = 2, HEADS = 4, HEAD_DIM = 16, BYTES = 4; // fp32
const OUT_INK = "#ffd2c9";

// Drawn in viewBox units; the SVG scales to the panel width, so all 19 columns fit on a phone.
const CW = 30, CH = 20, GAP = 3, X0 = 44, HEAD_Y = 46, ROWS_Y = 58;
const W = X0 + TEXT.length * CW + 4;
const H = ROWS_Y + PASSES * (CH + GAP) + 4;

const show = (ch: string) => (ch === " " ? "␣" : ch);
const name = (i: number) => `"${show(TEXT[i])}" (position ${i + 1})`;

type Mode = "none" | "cache";
type State = "new" | "again" | "cached" | "output" | "off";
type Sel = { mode: Mode; pass: number; pos: number } | null;

// What happens to position `pos` (0-based) in forward pass `pass` (1-based).
function stateOf(mode: Mode, pass: number, pos: number): State {
  const seen = P0 + pass - 1; // tokens the model has as input in this pass
  if (pos === seen) return "output";
  if (pos > seen) return "off";
  const firstTime = pass === 1 || pos === seen - 1;
  if (firstTime) return "new";
  return mode === "none" ? "again" : "cached";
}

const tokensThisPass = (mode: Mode, p: number) => (mode === "none" ? P0 + p - 1 : p === 1 ? P0 : 1);
const tokensSoFar = (mode: Mode, p: number) =>
  mode === "none" ? (P0 - 1) * p + (p * (p + 1)) / 2 : P0 + (p - 1);

function explain(s: NonNullable<Sel>): string {
  const panel = s.mode === "none" ? "Without a cache" : "With the cache";
  const st = stateOf(s.mode, s.pass, s.pos);
  if (st === "off") return `${panel}, pass ${s.pass}: ${name(s.pos)} doesn't exist yet.`;
  if (st === "output")
    return `${panel}, pass ${s.pass}: this is the character the pass outputs, ${name(s.pos)}. It is not run in this pass; it becomes an input of pass ${s.pass + 1}.`;
  if (st === "new")
    return s.pass === 1
      ? `${panel}, pass 1 (the prompt): ${name(s.pos)} goes through both layers for the first time. Its K and V are computed${s.mode === "cache" ? " and stored in the cache" : ""}.`
      : `${panel}, pass ${s.pass}: ${name(s.pos)} is the newest input. It goes through both layers for the first time${s.mode === "cache" ? ", and its K and V are appended to the cache" : ""}.`;
  if (st === "again")
    return `Without a cache, pass ${s.pass}: ${name(s.pos)} goes through both layers again. Because of the causal mask its K and V come out the same as in pass ${s.pass - 1}, up to rounding. Wasted work.`;
  const stored = s.pos < P0 ? 1 : s.pos - P0 + 2;
  return `With the cache, pass ${s.pass}: ${name(s.pos)} is not run. Its K and V are read from the cache, where they were stored in pass ${stored}.`;
}

function Panel({ mode, pass, sel, setSel }: { mode: Mode; pass: number; sel: Sel; setSel: (s: Sel) => void }) {
  const title = mode === "none" ? "Without a cache: tokens run in each pass" : "With a KV cache: tokens run in each pass";
  return (
    <div className="min-w-0">
      <p className="text-[12px] uppercase tracking-[0.1em] text-white/55 mb-1">{title}</p>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none" role="img" aria-label={title}>
        <text x={X0} y={18} fontSize="17" fill={C.dim} fontFamily="ui-monospace, monospace">token position → (the text so far)</text>
        <text x={X0 - 8} y={HEAD_Y} textAnchor="end" fontSize="15" fill={C.dim} fontFamily="ui-monospace, monospace">pass</text>
        {TEXT.split("").map((ch, i) => {
          const visible = i < P0 + pass;
          const isOut = i === P0 + pass - 1;
          const x = X0 + i * CW;
          return (
            <g key={i}>
              {isOut && <rect x={x} y={HEAD_Y - 19} width={CW - GAP} height={25} rx={4} fill="rgba(255,210,201,0.14)" stroke={OUT_INK} strokeDasharray="3 2" />}
              <text x={x + (CW - GAP) / 2} y={HEAD_Y} textAnchor="middle" fontSize="20"
                fill={!visible ? "rgba(255,255,255,0.12)" : i < P0 ? C.ink : OUT_INK} fontFamily="ui-monospace, monospace">{show(ch)}</text>
            </g>
          );
        })}
        {Array.from({ length: PASSES }).map((_, r) => {
          const p = r + 1;
          const y = ROWS_Y + r * (CH + GAP);
          const shown = p <= pass;
          return (
            <g key={p} opacity={shown ? 1 : 0.12}>
              <text x={X0 - 8} y={y + 15} textAnchor="end" fontSize="15" fill={p === pass ? "#fff" : C.dim} fontFamily="ui-monospace, monospace">{p}</text>
              {TEXT.split("").map((ch, i) => {
                const st = shown ? stateOf(mode, p, i) : "off";
                const isSel = sel && sel.mode === mode && sel.pass === p && sel.pos === i;
                const fill = st === "new" ? C.math : st === "again" ? "rgba(239,125,106,0.38)" : st === "output" ? "rgba(255,210,201,0.10)" : "transparent";
                const stroke = st === "cached" ? C.kv : st === "output" ? OUT_INK : C.grid;
                const x = X0 + i * CW;
                return (
                  <g key={i} className="cursor-pointer"
                    onMouseEnter={() => shown && setSel({ mode, pass: p, pos: i })}
                    onClick={() => shown && setSel({ mode, pass: p, pos: i })}>
                    <rect x={x} y={y} width={CW - GAP} height={CH} rx={3}
                      fill={fill} stroke={isSel ? "#fff" : st === "new" || st === "again" ? "none" : stroke} strokeWidth={isSel ? 2 : 1.2}
                      strokeDasharray={(st === "off" || st === "output") && !isSel ? "3 2" : undefined} />
                    {st === "output" && (
                      <text x={x + (CW - GAP) / 2} y={y + 15} textAnchor="middle" fontSize="15" fill={OUT_INK} fontFamily="ui-monospace, monospace" pointerEvents="none">{show(ch)}</text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:gap-3">
        <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
          <div className="text-[10.5px] sm:text-[11px] uppercase tracking-wider text-white/45">tokens run in pass {pass}</div>
          <div className="font-mono text-lg" style={{ color: C.math }}>{tokensThisPass(mode, pass)}</div>
        </div>
        <div className="rounded-xl bg-white/[0.04] border border-white/10 px-3 py-2">
          <div className="text-[10.5px] sm:text-[11px] uppercase tracking-wider text-white/45">tokens run, passes 1 to {pass}</div>
          <div className="font-mono text-lg" style={{ color: C.math }}>{tokensSoFar(mode, pass)}</div>
        </div>
      </div>
    </div>
  );
}

function Key({ children, style }: { children: React.ReactNode; style: React.CSSProperties }) {
  return <span className="flex items-center gap-1.5"><span className="inline-block w-4 h-3 rounded-sm" style={style} />{children}</span>;
}

export default function CacheFig() {
  const [pass, setPass] = useState(6);
  const [sel, setSel] = useState<Sel>(null);
  const cached = P0 + pass - 1; // tokens in the cache after this pass
  const numbers = LAYERS * 2 * HEADS * cached * HEAD_DIM;
  const active = sel && sel.pass <= pass ? sel : null;

  return (
    <Figure caption={<>The real run from this post: prompt &ldquo;the cat&rdquo;, then 12 generated characters. Each row is one forward pass; each square is one token position. In each row, the dashed square with a character in it is what that pass outputs. It isn&apos;t run until the next pass.</>}>
      <label className="block mb-3">
        <div className="flex justify-between gap-3 text-sm mb-1.5">
          <span className="text-white/60">Drag the slider to step through the forward passes (pass 1 is the prompt, each later pass adds one character)</span>
          <span className="font-mono text-white">{pass}</span>
        </div>
        <input type="range" min={1} max={PASSES} step={1} value={pass} onChange={(e) => setPass(Number(e.target.value))} className="w-full accent-[#ef7d6a]" />
        <div className="flex justify-between mt-1 font-mono text-[10px] text-white/40">
          {Array.from({ length: PASSES }).map((_, i) => (
            <button key={i} type="button" onClick={() => setPass(i + 1)} className={i + 1 === pass ? "text-white" : "hover:text-white/70"}>{i + 1}</button>
          ))}
        </div>
      </label>

      <p className="mb-4 min-h-[4.5rem] sm:min-h-[3rem] rounded-lg bg-white/[0.04] px-3 py-2 text-[14px] leading-relaxed text-white/80">
        {active ? explain(active) : "Hover or tap any square to see what happens to that token in that pass."}
      </p>

      <div className="flex flex-wrap gap-x-5 gap-y-1.5 mb-4 text-[12.5px] text-white/70">
        <Key style={{ background: C.math }}>run, first time</Key>
        <Key style={{ background: "rgba(239,125,106,0.38)" }}>run again, same result</Key>
        <Key style={{ border: `1px solid ${C.kv}` }}>K and V read from the cache</Key>
        <Key style={{ border: `1px dashed ${OUT_INK}`, background: "rgba(255,210,201,0.10)" }}>output of the pass</Key>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Panel mode="none" pass={pass} sel={active} setSel={setSel} />
        <Panel mode="cache" pass={pass} sel={active} setSel={setSel} />
      </div>

      <div className="mt-5 rounded-xl border border-white/10 px-4 py-3 font-mono text-[12.5px] leading-6 text-white/75">
        <p className="text-[11px] uppercase tracking-[0.1em] text-white/45 font-sans mb-1">KV cache after pass {pass}</p>
        <p>
          k and v in each layer: (1, {HEADS} heads, <span style={{ color: C.kv }}>{cached} tokens</span>, {HEAD_DIM})
        </p>
        <p>
          {LAYERS} layers × 2 (k, v) × {HEADS} heads × <span style={{ color: C.kv }}>{cached}</span> tokens × {HEAD_DIM} = {numbers.toLocaleString()} numbers
        </p>
        <p>{numbers.toLocaleString()} × {BYTES} bytes = {(numbers * BYTES).toLocaleString()} bytes ({cached} KB at 1 KB = 1,024 bytes per token)</p>
      </div>
    </Figure>
  );
}
