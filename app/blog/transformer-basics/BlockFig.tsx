"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { C, Figure } from "../components/kit";

type Stage = { id: string; name: string; kind: "io" | "norm" | "attn" | "ffn" | "add" | "head"; shape: string; params?: string; what: string; formula?: string };

// Llama-2-7B: d = 4096, h = 32, d_k = 128, d_ff = 11008, V = 32000, L = 32.
const BEFORE: Stage[] = [
  { id: "emb", name: "Token embedding", kind: "io", shape: "(n) → (n, 4096)", params: "32,000 × 4,096 ≈ 131M",
    what: "Each token ID picks one row of the embedding table. This row is the start of the token's residual stream, the vector every layer reads from and writes back into.", formula: "X = E[ids]" },
];
const LAYER: Stage[] = [
  { id: "n1", name: "RMSNorm", kind: "norm", shape: "(n, 4096) → (n, 4096)", params: "4,096",
    what: "Rescales each token's vector to a steady size so the next step sees well-behaved numbers. It works on each token separately.", formula: "x / rms(x) ⊙ γ" },
  { id: "qkv", name: "Q, K, V projections", kind: "attn", shape: "(n, 4096) → 3 × (n, 4096)", params: "3 × 4,096² ≈ 50M",
    what: "Three learned matrices turn each token's vector into a query (what it's looking for), a key (how it can be found) and a value (what it hands over). RoPE rotates Q and K by position here.", formula: "Q = XW_Q,  K = XW_K,  V = XW_V" },
  { id: "heads", name: "Split into heads", kind: "attn", shape: "(n, 4096) → (32, n, 128)", what: "Reshape only, no new numbers. Each of the 32 heads gets its own 128-wide slice of Q, K and V and does attention on its own." },
  { id: "scores", name: "Scores, mask, softmax", kind: "attn", shape: "(32, n, n)",
    what: "Every query is compared to every key with a dot product. In a decoder, scores for later tokens are set to −∞ so a token can't see the future. Softmax turns each row into weights that sum to 1.", formula: "A = softmax(QKᵀ/√128 + mask)" },
  { id: "mix", name: "Weighted sum of values", kind: "attn", shape: "(32, n, n) · (32, n, 128) → (n, 4096)",
    what: "Each token's output is its weights times the values: a blend of information from the tokens it attended to. The 32 heads are glued back together.", formula: "O = A V" },
  { id: "wo", name: "Output projection", kind: "attn", shape: "(n, 4096) → (n, 4096)", params: "4,096² ≈ 17M", what: "Mixes the 32 heads' results into one vector per token.", formula: "O W_O" },
  { id: "add1", name: "Add to residual", kind: "add", shape: "(n, 4096)", what: "Attention's output is added to the input instead of replacing it. Information and gradients always have a direct path through the layer.", formula: "H = X + attn(norm(X))" },
  { id: "n2", name: "RMSNorm", kind: "norm", shape: "(n, 4096) → (n, 4096)", params: "4,096", what: "Same as before, this time ahead of the FFN." },
  { id: "up", name: "FFN up + gate (SwiGLU)", kind: "ffn", shape: "(n, 4096) → (n, 11008)", params: "2 × 4,096 × 11,008 ≈ 90M",
    what: "Each token on its own is widened to 11,008 units. One branch goes through SiLU and gates the other. This is where the nonlinearity lives.", formula: "SiLU(xW₁) ⊙ (xW₃)" },
  { id: "down", name: "FFN down", kind: "ffn", shape: "(n, 11008) → (n, 4096)", params: "11,008 × 4,096 ≈ 45M", what: "Squeezes back to the model width so the result can be added to the residual stream.", formula: "· W₂" },
  { id: "add2", name: "Add to residual", kind: "add", shape: "(n, 4096)", what: "The FFN's output is added on. This vector is the input to the next layer.", formula: "X' = H + ffn(norm(H))" },
];
const AFTER: Stage[] = [
  { id: "nf", name: "Final RMSNorm", kind: "norm", shape: "(n, 4096)", params: "4,096", what: "One last normalization after the 32nd layer." },
  { id: "head", name: "LM head + softmax", kind: "head", shape: "(n, 4096) → (n, 32000)", params: "4,096 × 32,000 ≈ 131M",
    what: "Projects each token's vector onto the vocabulary: one score (logit) per possible next token. Softmax turns the last row into probabilities, and the model picks the next token from those.", formula: "p = softmax(x W_vocab)" },
];

const COLORS: Record<Stage["kind"], string> = { io: C.ink, norm: "#9aa1b2", attn: C.q, ffn: C.math, add: C.v, head: C.ink };

function Row({ s, sel, onSel }: { s: Stage; sel: string; onSel: (id: string) => void }) {
  const on = sel === s.id;
  const color = COLORS[s.kind];
  return (
    <button onClick={() => onSel(s.id)}
      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left text-[14px] transition-all border ${on ? "bg-white/[0.08] border-white/30" : "border-transparent hover:bg-white/[0.04]"}`}
    >
      {s.kind === "add"
        ? <span className="w-6 h-6 rounded-full grid place-items-center text-[15px] font-bold shrink-0" style={{ background: `${color}33`, color }}>+</span>
        : <span className="w-6 h-6 rounded-md shrink-0" style={{ background: `${color}33`, border: `1.5px solid ${color}` }} />}
      <span className={on ? "text-white" : "text-white/75"}>{s.name}</span>
    </button>
  );
}

export default function BlockFig() {
  const [sel, setSel] = useState("qkv");
  const all = [...BEFORE, ...LAYER, ...AFTER];
  const s = all.find((x) => x.id === sel)!;

  return (
    <Figure caption={<>A decoder block as Llama uses it, with Llama-2-7B sizes. Tap or click any step. <span style={{ color: "#2f6fe0" }}>Blue</span> steps are attention, <span style={{ color: "#d4513b" }}>red</span> are the FFN, <span style={{ color: "#16924f" }}>green</span> are residual adds. <i>n</i> is the number of tokens.</>}>
      <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] gap-6">
        <div>
          {BEFORE.map((x) => <Row key={x.id} s={x} sel={sel} onSel={setSel} />)}
          <div className="relative my-2 rounded-2xl border border-dashed border-white/20 p-2 pt-7">
            <span className="absolute top-2 left-4 text-[11px] uppercase tracking-[0.14em] text-white/45">one layer · repeated 32 times</span>
            {LAYER.map((x) => <Row key={x.id} s={x} sel={sel} onSel={setSel} />)}
          </div>
          {AFTER.map((x) => <Row key={x.id} s={x} sel={sel} onSel={setSel} />)}
        </div>

        <div className="md:sticky md:top-24 self-start">
          <AnimatePresence mode="wait">
            <motion.div key={s.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
              className="rounded-2xl bg-white/[0.04] border border-white/10 p-6"
            >
              <p className="text-[11px] uppercase tracking-[0.14em] mb-2" style={{ color: COLORS[s.kind] }}>{s.kind === "add" ? "residual" : s.kind === "io" || s.kind === "head" ? "outside the layers" : s.kind === "norm" ? "normalization" : s.kind === "attn" ? "attention" : "feed-forward"}</p>
              <h3 className="text-xl text-white font-semibold mb-3">{s.name}</h3>
              <p className="text-[15px] leading-relaxed text-white/75 mb-5">{s.what}</p>
              {s.formula && <p className="font-mono text-[14px] text-white mb-4 px-3 py-2 rounded-lg bg-black/30">{s.formula}</p>}
              <dl className="grid grid-cols-[5.5rem_1fr] gap-y-2 text-[13px] font-mono">
                <dt className="text-white/45">shape</dt><dd className="text-white/90">{s.shape}</dd>
                <dt className="text-white/45">params</dt><dd className="text-white/90">{s.params ?? "none"}</dd>
              </dl>
            </motion.div>
          </AnimatePresence>
          <p className="mt-4 text-[13px] leading-relaxed text-white/50 font-mono">
            per layer ≈ 50M + 17M + 90M + 45M ≈ 202M<br />
            × 32 layers ≈ 6.5B, + embeddings and head ≈ 6.7B
          </p>
        </div>
      </div>
    </Figure>
  );
}
