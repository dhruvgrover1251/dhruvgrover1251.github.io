// Listed in reading order. Part 1 is the prerequisite for part 2.
import type { Post } from "../lib/seo";

export const POSTS: Post[] = [
  {
    slug: "transformer-basics",
    series: "Foundations",
    title: "How transformers work: Q, K, V and the transformer block",
    description:
      "Tokens, embeddings, positions, queries, keys and values, the transformer block, and how encoders and decoders differ. With the shape of every tensor along the way.",
    date: "2026-12-13",
    updated: "2026-12-25",
    dateLabel: "December 13, 2026",
    tags: ["Transformers", "Attention", "LLMs"],
  },
  {
    slug: "tiny-decoder-kv-cache",
    series: "Foundations",
    title: "Build a tiny decoder with a KV cache in PyTorch",
    description:
      "A decoder-only transformer small enough to read in one sitting, written in plain PyTorch, then made faster with a KV cache.",
    date: "2026-12-27",
    dateLabel: "December 27, 2026",
    tags: ["Transformers", "PyTorch", "KV cache"],
  },
  {
    slug: "llm-inference",
    series: "LLM inference",
    title: "LLM inference explained: prefill, decode and the KV cache",
    description:
      "What a language model does between reading your prompt and writing the next token, worked by hand on a three-word example and then scaled up to a 7B model.",
    date: "2026-12-13",
    updated: "2026-12-27",
    dateLabel: "December 13, 2026",
    tags: ["LLM inference", "KV cache", "GPUs"],
  },
];
