"use client";

import { useState } from "react";
import { Figure } from "../components/kit";

// Toy: d = 4 numbers per token, 2 heads of 2 numbers each.
const H1 = "#7dd3fc";
const H2 = "#fda4af";
const GLUED = [0.8, -0.3, 0.2, 0.9]; // [a1, a2 | b1, b2]
const HEAD = [0, 0, 1, 1];
const NAMES = ["a₁", "a₂", "b₁", "b₂"];
const WO = [
  [0.5, -0.2, 0.1, 0.7],
  [0.3, 0.6, -0.4, 0.2],
  [-0.1, 0.4, 0.8, 0.3],
  [0.6, -0.5, 0.2, 0.4],
];
const OUT = [0, 1, 2, 3].map((i) => GLUED.reduce((s, g, j) => s + g * WO[j][i], 0));
const hc = (j: number) => (HEAD[j] === 0 ? H1 : H2);
const sgn = (x: number) => (x < 0 ? `(${x.toFixed(1)})` : x.toFixed(1));

function Label({ children }: { children: React.ReactNode }) {
  return <p className="text-[11px] uppercase tracking-[0.1em] text-white/45 mb-1.5 text-center whitespace-nowrap">{children}</p>;
}

// Concat(head1, head2) · W_O, drawn as a real row × matrix = row.
export default function HeadsFig() {
  const [col, setCol] = useState(0);
  const terms = GLUED.map((g, j) => g * WO[j][col]);
  const part1 = terms[0] + terms[1];
  const part2 = terms[2] + terms[3];

  return (
    <Figure
      caption={
        <>
          Two heads, four numbers. Head 1 returned a₁, a₂ and head 2 returned b₁, b₂. Gluing puts them in one row
          (1 × 4). Multiplying by W<sub>O</sub> (4 × 4) gives a new row (1 × 4). Click an output number: it uses one
          column of W<sub>O</sub>, and every glued number goes into it, so each output mixes both heads.
        </>
      }
    >
      <div className="flex flex-col md:flex-row items-center justify-center gap-4 md:gap-5">
        <div>
          <Label>glued heads (1 × 4)</Label>
          <div className="flex gap-1">
            {GLUED.map((g, j) => (
              <div key={j} className="w-11 h-11 rounded-md flex flex-col items-center justify-center font-mono text-black/80 leading-tight"
                style={{ background: hc(j), outline: "none" }}>
                <span className="text-[10px] opacity-70">{NAMES[j]}</span>
                <span className="text-[12px]">{g.toFixed(1)}</span>
              </div>
            ))}
          </div>
          <div className="flex gap-1 mt-1 text-[10px] text-center">
            <span className="w-[5.75rem]" style={{ color: H1 }}>head 1</span>
            <span className="w-[5.75rem]" style={{ color: H2 }}>head 2</span>
          </div>
        </div>

        <span className="text-white/60 font-mono text-lg">×</span>

        <div>
          <Label>W<sub>O</sub> (4 × 4)</Label>
          <div className="grid grid-cols-4 gap-1">
            {WO.map((row, j) =>
              row.map((w, i) => (
                <button key={`${j}-${i}`} onClick={() => setCol(i)}
                  className="w-11 h-11 rounded-md font-mono text-[12px] transition-colors"
                  style={{
                    background: i === col ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.05)",
                    color: i === col ? hc(j) : "rgba(255,255,255,0.45)",
                  }}>
                  {w.toFixed(1)}
                </button>
              )),
            )}
          </div>
        </div>

        <span className="text-white/60 font-mono text-lg">=</span>

        <div>
          <Label>output (1 × 4), click one</Label>
          <div className="flex gap-1">
            {OUT.map((o, i) => (
              <button key={i} onClick={() => setCol(i)}
                className="w-11 h-11 rounded-md font-mono text-[12px] transition-colors"
                style={{
                  background: i === col ? "#f4f4f5" : "rgba(255,255,255,0.08)",
                  color: i === col ? "#111318" : "rgba(255,255,255,0.8)",
                }}>
                {o.toFixed(2)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-7 font-mono text-[13px] leading-7 text-center">
        <p className="text-white/60">output {col + 1} = row · column {col + 1} of W<sub>O</sub></p>
        <p>
          {GLUED.map((g, j) => (
            <span key={j} style={{ color: hc(j) }}>
              {j > 0 && <span className="text-white/50"> + </span>}
              {g.toFixed(1)}·{sgn(WO[j][col])}
            </span>
          ))}
        </p>
        <p>
          <span style={{ color: H1 }}>head 1 part {part1.toFixed(2)}</span>
          <span className="text-white/50"> + </span>
          <span style={{ color: H2 }}>head 2 part {part2.toFixed(2)}</span>
          <span className="text-white"> = {OUT[col].toFixed(2)}</span>
        </p>
      </div>
    </Figure>
  );
}
