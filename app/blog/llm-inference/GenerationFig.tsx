"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { C, Figure, Pill, Wide } from "../components/kit";

const PROMPT = ["The", "cat", "sat", "on", "the"];
const GEN = ["mat", ".", "It", "purred", "."];
const TOKENS = [...PROMPT, ...GEN];
const LAYERS = 4;
const X0 = 78, STEP = 78, CHIP = 68, ROW_Y = 96, CELL = 26;
const MAX = GEN.length; // steps: 0 idle, 1 prefill, 2..5 decode

export default function GenerationFig() {
  const [s, setS] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    if (s >= MAX) { setPlaying(false); return; }
    const t = setTimeout(() => setS((v) => v + 1), s === 0 ? 400 : 1900);
    return () => clearTimeout(t);
  }, [playing, s]);

  const cached = s === 0 ? 0 : PROMPT.length + (s - 1);  // columns in the KV cache
  const shown = s === 0 ? PROMPT.length : PROMPT.length + s; // tokens visible on the top row
  const isPrefill = s === 1;
  const fresh = (col: number) => (isPrefill ? col < PROMPT.length : s > 1 && col === cached - 1);
  const working = isPrefill ? [0, 1, 2, 3, 4] : s > 1 ? [cached - 1] : [];

  const label =
    s === 0 ? "A prompt of 5 tokens. Nothing computed yet."
    : isPrefill ? "Prefill: all 5 prompt tokens go through the model in one pass. Every layer stores their K and V. Next token: \"mat\""
    : `Decode step ${s - 1}: only "${TOKENS[cached - 1]}" goes through the model. It adds one column to the cache and reads all ${cached}. Next token: "${TOKENS[shown - 1]}"`;

  return (
    <Figure caption={<>Each column is one token&apos;s cached <span style={{ color: "#c27803" }}>keys</span> and <span style={{ color: "#16924f" }}>values</span>, one cell per layer. Prefill fills many columns at once. Decode adds one per step. The <span style={{ color: "#2f6fe0" }}>query</span> is used once and thrown away.</>}>
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Pill active={playing} onClick={() => { if (s >= MAX) setS(0); setPlaying(!playing); }}>{playing ? "Pause" : s >= MAX ? "Replay" : "Play"}</Pill>
        <Pill active={false} onClick={() => { setPlaying(false); setS((v) => Math.min(MAX, v + 1)); }}>Step</Pill>
        <Pill active={false} onClick={() => { setPlaying(false); setS(0); }}>Reset</Pill>
        <span className="w-full sm:w-auto sm:ml-auto text-xs font-mono text-white/50">KV cache: {cached} tokens × {LAYERS} layers</span>
      </div>

      <Wide min={620}>
      <svg viewBox="0 0 880 270" className="w-full h-auto select-none">
        {/* layer labels */}
        {Array.from({ length: LAYERS }).map((_, l) => (
          <text key={l} x={X0 - 14} y={ROW_Y + 14 + l * (CELL + 8) + CELL / 2} textAnchor="end" fontSize="11" fill={C.dim} fontFamily="ui-monospace, monospace">L{l + 1}</text>
        ))}

        {TOKENS.map((tok, i) => {
          const x = X0 + i * STEP;
          const visible = i < shown;
          const generated = i >= PROMPT.length;
          return (
            <g key={i}>
              <AnimatePresence>
                {visible && (
                  <motion.g initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, delay: generated && i === shown - 1 && s > 0 ? 0.9 : 0 }}>
                    <rect x={x} y={20} width={CHIP} height={34} rx={9}
                      fill={generated ? "rgba(239,125,106,0.14)" : "rgba(255,255,255,0.05)"}
                      stroke={working.includes(i) ? C.q : generated ? C.math : "rgba(255,255,255,0.18)"} strokeWidth={working.includes(i) ? 1.8 : 1} />
                    <text x={x + CHIP / 2} y={42} textAnchor="middle" fontSize="14" fill={generated ? "#ffd2c9" : C.ink} fontFamily="Georgia, serif">{tok}</text>
                  </motion.g>
                )}
              </AnimatePresence>

              {/* query: appears on tokens being processed, then fades */}
              <AnimatePresence>
                {working.includes(i) && (
                  <motion.circle key={`q-${s}-${i}`} cx={x + CHIP / 2} cy={70} r={6} fill={C.q}
                    initial={{ opacity: 0, scale: 0 }} animate={{ opacity: [0, 1, 1, 0], scale: [0, 1.2, 1, 0.6] }} transition={{ duration: 1.6, times: [0, 0.15, 0.7, 1] }} />
                )}
              </AnimatePresence>

              {/* cache column */}
              {Array.from({ length: LAYERS }).map((_, l) => {
                const y = ROW_Y + 14 + l * (CELL + 8);
                const on = i < cached;
                const delay = fresh(i) ? 0.15 + l * 0.18 : 0;
                return (
                  <g key={l}>
                    <rect x={x} y={y} width={CHIP} height={CELL} rx={6} fill="none" stroke={C.grid} strokeDasharray="3 4" />
                    <AnimatePresence>
                      {on && (
                        <motion.g key={`c-${i}-${l}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35, delay }}>
                          <rect x={x} y={y} width={CHIP / 2 - 1} height={CELL} rx={6} fill={C.k} fillOpacity={0.85} />
                          <rect x={x + CHIP / 2 + 1} y={y} width={CHIP / 2 - 1} height={CELL} rx={6} fill={C.v} fillOpacity={0.85} />
                          <text x={x + CHIP / 4} y={y + 17} textAnchor="middle" fontSize="11" fill="#1b1d22" fontWeight="600" fontFamily="ui-monospace, monospace">K</text>
                          <text x={x + (3 * CHIP) / 4} y={y + 17} textAnchor="middle" fontSize="11" fill="#1b1d22" fontWeight="600" fontFamily="ui-monospace, monospace">V</text>
                        </motion.g>
                      )}
                    </AnimatePresence>
                  </g>
                );
              })}
            </g>
          );
        })}

        {/* decode: the new query reads every cached column */}
        <AnimatePresence>
          {s > 1 && Array.from({ length: cached }).map((_, j) => {
            const from = X0 + (cached - 1) * STEP + CHIP / 2;
            const to = X0 + j * STEP + CHIP / 2;
            return (
              <motion.path key={`r-${s}-${j}`} d={`M ${from} 70 Q ${(from + to) / 2} ${50} ${to} ${ROW_Y + 10}`} fill="none" stroke={C.q} strokeWidth={1.2}
                initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 0.55 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, delay: 0.3 + j * 0.04 }} />
            );
          })}
        </AnimatePresence>
      </svg>
      </Wide>

      <AnimatePresence mode="wait">
        <motion.p key={s} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2 text-[15px] leading-relaxed text-white/80 min-h-[3rem]">
          {label}
        </motion.p>
      </AnimatePresence>
    </Figure>
  );
}
