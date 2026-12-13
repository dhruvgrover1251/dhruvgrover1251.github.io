"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { C, Figure, Pill } from "../components/kit";

type Mask = { title: string; rows: string[]; cols: string[]; allow: (i: number, j: number) => boolean; rowColor: string; colColor: string };

const SRC = ["le", "chat", "noir"];
const TGT = ["the", "black", "cat"];
const TOK = ["the", "cat", "sat"];

const ARCHS = {
  enc: {
    label: "Encoder only",
    examples: "BERT, RoBERTa",
    trained: "Hide about 15% of the tokens and predict them from both sides.",
    good: "Understanding text: classification, tagging, search embeddings. The BERT NER models I use for PII redaction at work are encoders.",
    stack: [{ name: "Self-attention, no mask", c: C.q }, { name: "FFN", c: C.math }],
    top: "one vector per token → task head",
    masks: [{ title: "self-attention", rows: TOK, cols: TOK, allow: () => true, rowColor: C.q, colColor: C.k }] as Mask[],
    note: "Every token sees every other token, in both directions.",
  },
  dec: {
    label: "Decoder only",
    examples: "GPT, Llama, Mistral",
    trained: "Predict the next token at every position of ordinary text.",
    good: "Generating text one token at a time. This is what LLMs are.",
    stack: [{ name: "Masked self-attention", c: C.q }, { name: "FFN", c: C.math }],
    top: "LM head → next-token probabilities",
    masks: [{ title: "masked self-attention", rows: TOK, cols: TOK, allow: (i: number, j: number) => j <= i, rowColor: C.q, colColor: C.k }] as Mask[],
    note: "A token sees itself and the tokens before it. Never the ones after.",
  },
  encdec: {
    label: "Encoder–decoder",
    examples: "the original Transformer, T5, Whisper",
    trained: "Turn an input sequence into an output sequence, like French into English.",
    good: "Translation, summarization, speech to text.",
    stack: [{ name: "Masked self-attention", c: C.q }, { name: "Cross-attention (K, V from encoder)", c: C.kv }, { name: "FFN", c: C.math }],
    top: "LM head → next target token",
    masks: [
      { title: "decoder self-attention", rows: TGT, cols: TGT, allow: (i: number, j: number) => j <= i, rowColor: C.q, colColor: C.k },
      { title: "cross-attention", rows: TGT, cols: SRC, allow: () => true, rowColor: C.q, colColor: C.kv },
    ] as Mask[],
    note: "The encoder reads \"le chat noir\" with no mask. In cross-attention the decoder's queries look at the encoder's keys and values, so every target word can see the whole source sentence.",
  },
};
type Key = keyof typeof ARCHS;

function MaskGrid({ m, hover, setHover }: { m: Mask; hover: string; setHover: (s: string) => void }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.14em] text-white/45 mb-2">{m.title}</p>
      <div className="inline-grid gap-1" style={{ gridTemplateColumns: `4rem repeat(${m.cols.length}, 2.6rem)` }}>
        <span />
        {m.cols.map((c) => <span key={c} className="text-center text-[12px] font-mono" style={{ color: m.colColor }}>{c}</span>)}
        {m.rows.map((r, i) => (
          <div key={r} className="contents">
            <span className="text-right pr-2 text-[12px] font-mono self-center" style={{ color: m.rowColor }}>{r}</span>
            {m.cols.map((c, j) => {
              const ok = m.allow(i, j);
              return (
                <motion.div key={c} layout onMouseEnter={() => setHover(`"${r}" ${ok ? "can" : "can't"} look at "${c}"`)} onClick={() => setHover(`"${r}" ${ok ? "can" : "can't"} look at "${c}"`)} onMouseLeave={() => setHover("")}
                  className="h-10 rounded-md cursor-default"
                  style={{ background: ok ? `${m.colColor}cc` : "repeating-linear-gradient(45deg,#1b1e25 0 5px,#23262e 5px 10px)" }} />
              );
            })}
          </div>
        ))}
      </div>
      <p className="mt-2 text-[11px] text-white/40">rows: queries · columns: keys</p>
    </div>
  );
}

function Stack({ title, blocks, top, wide }: { title: string; blocks: { name: string; c: string }[]; top: string; wide?: boolean }) {
  return (
    <div className={wide ? "flex-1" : ""}>
      <p className="text-center text-[12px] text-white/50 mb-2">{top}</p>
      <div className="rounded-2xl border border-white/15 p-3 space-y-2 bg-white/[0.02]">
        <p className="text-[11px] uppercase tracking-[0.14em] text-white/45 px-1">{title} · N layers</p>
        {[...blocks].reverse().map((b) => (
          <div key={b.name} className="rounded-lg px-3 py-2 text-[13px] text-white/90" style={{ background: `${b.c}22`, border: `1px solid ${b.c}88` }}>{b.name}</div>
        ))}
      </div>
      <p className="text-center text-[12px] text-white/50 mt-2">embeddings + positions</p>
    </div>
  );
}

export default function ArchFig() {
  const [k, setK] = useState<Key>("dec");
  const [hover, setHover] = useState("");
  const a = ARCHS[k];

  return (
    <Figure caption={<>The three ways to arrange transformer blocks. The grids show which tokens each query is allowed to look at: filled cells are allowed, striped cells are masked. Hover or tap a cell to read it.</>}>
      <div className="flex flex-wrap gap-2 mb-6">
        {(Object.keys(ARCHS) as Key[]).map((x) => <Pill key={x} active={k === x} onClick={() => setK(x)}>{ARCHS[x].label}</Pill>)}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={k} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}
          className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 items-start"
        >
          <div>
            {k === "encdec" ? (
              <div className="flex gap-3 items-end">
                <Stack title="Encoder" blocks={ARCHS.enc.stack} top={"output → decoder's K, V"} wide />
                <Stack title="Decoder" blocks={a.stack} top={a.top} wide />
              </div>
            ) : (
              <div className="max-w-[260px]"><Stack title={k === "enc" ? "Encoder" : "Decoder"} blocks={a.stack} top={a.top} /></div>
            )}
            <dl className="mt-6 space-y-3 text-[14px] leading-relaxed">
              <div><dt className="text-[11px] uppercase tracking-[0.14em] text-white/45">examples</dt><dd className="text-white/85">{a.examples}</dd></div>
              <div><dt className="text-[11px] uppercase tracking-[0.14em] text-white/45">trained to</dt><dd className="text-white/85">{a.trained}</dd></div>
              <div><dt className="text-[11px] uppercase tracking-[0.14em] text-white/45">good at</dt><dd className="text-white/85">{a.good}</dd></div>
            </dl>
          </div>

          <div className="space-y-6">
            {a.masks.map((m) => <MaskGrid key={m.title} m={m} hover={hover} setHover={setHover} />)}
            <p className="text-[14px] leading-relaxed text-white/70 min-h-[1.5rem]">{hover || a.note}</p>
          </div>
        </motion.div>
      </AnimatePresence>
    </Figure>
  );
}
