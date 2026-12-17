"use client";

import { useState } from "react";
import { C, Figure, Pill } from "../components/kit";

// Toy model: d = 8 numbers per token, split into h heads of d/h numbers each.
const D = 8;
const HEAD_COLORS = ["#7dd3fc", "#fda4af", "#fcd34d", "#86efac", "#c4b5fd", "#fdba74", "#67e8f9", "#f9a8d4"];
// Fixed made-up numbers so the figure is the same every time.
const CONCAT = Array.from({ length: D }, (_, j) => +(Math.sin(j * 1.9 + 0.4) * 0.9).toFixed(1));
const WO = Array.from({ length: D }, (_, j) => Array.from({ length: D }, (_, i) => +(Math.cos(j * 2.3 + i * 1.3 + 0.7) * 0.8).toFixed(1)));

const fmt = (x: number) => (x >= 1e12 ? `${(x / 1e12).toFixed(1)}T` : `${(x / 1e9).toFixed(1)}B`);
const cell = (x: number) => {
  const a = Math.min(1, Math.abs(x));
  return x >= 0 ? `rgba(244,244,245,${0.08 + a * 0.5})` : `rgba(239,125,106,${0.08 + a * 0.5})`;
};

export default function HeadsFig() {
  const [h, setH] = useState(4);
  const [col, setCol] = useState(0);
  const dk = D / h;
  const headOf = (j: number) => Math.floor(j / dk);
  const out = Array.from({ length: D }, (_, i) => CONCAT.reduce((s, c, j) => s + c * WO[j][i], 0));
  const perHead = Array.from({ length: h }, (_, hh) =>
    CONCAT.reduce((s, c, j) => s + (headOf(j) === hh ? c * WO[j][col] : 0), 0),
  );

  // Cost per layer for Llama-2-7B sizes, in multiply-adds.
  const [n, setN] = useState(1000);
  const [H, setHBig] = useState(32);
  const d = 4096;
  const split = { proj: 4 * n * d * d, attn: 2 * n * n * d };
  const full = { proj: 4 * n * d * d * H, attn: 2 * n * n * d * H };
  const tSplit = split.proj + split.attn;
  const tFull = full.proj + full.attn;

  return (
    <Figure
      caption={
        <>
          Left (top on phones): a toy token with 8 numbers. Each color is one head&apos;s output. Concat lays them end to end, and each
          output number is column <i>i</i> of W<sub>O</sub> dotted with that vector, so it takes a share from every
          head (click an output to see the shares). Right (below on phones): multiply-adds for one layer at Llama-2-7B sizes. Splitting
          4,096 numbers into heads costs the same as one head. Giving every head the full 4,096 numbers would multiply
          the cost by the number of heads.
        </>
      }
    >
      <div className="grid md:grid-cols-2 gap-8">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-5">
            <span className="text-[13px] text-white/55 mr-1">heads h =</span>
            {[1, 2, 4, 8].map((x) => (
              <Pill key={x} active={h === x} onClick={() => setH(x)}>{x}</Pill>
            ))}
            <span className="text-[13px] text-white/55 ml-1">so d<sub>k</sub> = 8/{h} = {dk}</span>
          </div>

          <div className="flex gap-3 justify-center">
            <div>
              <p className="text-[11px] uppercase tracking-[0.1em] text-white/45 mb-1.5 text-center">concat</p>
              <div className="flex flex-col gap-1">
                {CONCAT.map((c, j) => (
                  <div key={j} className="w-11 h-7 rounded flex items-center justify-center font-mono text-[11px] text-black/80"
                    style={{ background: HEAD_COLORS[headOf(j)] }}>
                    {c.toFixed(1)}
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-[1.4rem] text-white/50 self-center font-mono">×</div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.1em] text-white/45 mb-1.5 text-center">W<sub>O</sub> (8 × 8, learned)</p>
              <div className="grid grid-cols-8 gap-1">
                {WO.map((row, j) =>
                  row.map((w, i) => (
                    <button key={`${j}-${i}`} onClick={() => setCol(i)} aria-label={`column ${i + 1}`}
                      className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-sm transition-all"
                      style={{ background: cell(w), outline: i === col ? `1.5px solid ${HEAD_COLORS[headOf(j)]}` : "none" }} />
                  )),
                )}
              </div>
              <p className="text-[11px] uppercase tracking-[0.1em] text-white/45 mt-3 mb-1.5 text-center">output (click one)</p>
              <div className="grid grid-cols-8 gap-1">
                {out.map((o, i) => (
                  <button key={i} onClick={() => setCol(i)}
                    className="w-[26px] h-[26px] sm:w-7 sm:h-7 rounded-sm font-mono text-[8px] sm:text-[9px] text-white/90 transition-all"
                    style={{ background: cell(o / 2), outline: i === col ? "1.5px solid #fff" : "none" }}>
                    {o.toFixed(1)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-5 font-mono text-[12.5px] leading-6">
            <p className="text-white/60">output[{col + 1}] = Σ concat[j] · W<sub>O</sub>[j, {col + 1}]</p>
            <p className="flex flex-wrap gap-x-3">
              {perHead.map((p, hh) => (
                <span key={hh} style={{ color: HEAD_COLORS[hh] }}>head {hh + 1}: {p >= 0 ? "+" : ""}{p.toFixed(2)}</span>
              ))}
              <span className="text-white">= {out[col].toFixed(2)}</span>
            </p>
          </div>
        </div>

        <div>
          <p className="text-[11px] uppercase tracking-[0.14em] text-white/45 mb-3">Multiply-adds in one layer, d = 4,096</p>
          <label className="block mb-3">
            <div className="flex justify-between text-[13px] mb-1">
              <span className="text-white/55">tokens n</span>
              <span className="font-mono text-white">{n.toLocaleString()}</span>
            </div>
            <input type="range" min={100} max={4000} step={100} value={n} onChange={(e) => setN(Number(e.target.value))} className="w-full accent-[#5b9cf5]" />
          </label>
          <div className="flex flex-wrap items-center gap-2 mb-5">
            <span className="text-[13px] text-white/55 mr-1">heads</span>
            {[1, 8, 32].map((x) => (
              <Pill key={x} active={H === x} onClick={() => setHBig(x)}>{x}</Pill>
            ))}
          </div>

          <div className="space-y-4 text-[13px]">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-white/80">{H} heads × {(d / H).toLocaleString()} numbers (split)</span>
                <span className="font-mono text-white">{fmt(tSplit)}</span>
              </div>
              <div className="h-3 rounded-full bg-white/10 overflow-hidden flex">
                <div style={{ width: `${(split.proj / tFull) * 100}%`, background: C.weight }} />
                <div style={{ width: `${(split.attn / tFull) * 100}%`, background: C.math }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-white/80">{H} heads × 4,096 numbers (no split)</span>
                <span className="font-mono text-white">{fmt(tFull)}</span>
              </div>
              <div className="h-3 rounded-full bg-white/10 overflow-hidden flex">
                <div style={{ width: `${(full.proj / tFull) * 100}%`, background: C.weight }} />
                <div style={{ width: `${(full.attn / tFull) * 100}%`, background: C.math }} />
              </div>
            </div>
          </div>

          <div className="mt-4 flex gap-4 text-[12px] text-white/55">
            <span><span className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5 align-middle" style={{ background: C.weight }} />W<sub>Q</sub>, W<sub>K</sub>, W<sub>V</sub>, W<sub>O</sub>: 4·n·d²</span>
            <span><span className="inline-block w-2.5 h-2.5 rounded-sm mr-1.5 align-middle" style={{ background: C.math }} />QKᵀ and ×V: 2·n²·d</span>
          </div>
          <p className="mt-4 text-[14px] leading-relaxed text-white/70">
            {H === 1
              ? "One head of 4,096 numbers. Both rows are the same model."
              : `Splitting costs exactly what one head costs. Without the split, ${H} heads would cost ${H}× as much, ${fmt(tFull)} instead of ${fmt(tSplit)}.`}
          </p>
        </div>
      </div>
    </Figure>
  );
}
