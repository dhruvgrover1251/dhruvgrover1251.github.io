// Listed in reading order. Part 1 is the prerequisite for part 2.
import type { Post } from "../lib/seo";

export const POSTS: Post[] = [
  {
    slug: "transformer-basics",
    series: "LLM inference from scratch · Part 1",
    title: "How transformers work: Q, K, V and the decoder block",
    description:
      "Tokens, embeddings, positions, queries, keys and values, and the decoder block that an LLM stacks 32 times. With the shape of every tensor along the way.",
    date: "2026-12-13",
    dateLabel: "December 13, 2026",
    tags: ["Transformers", "Attention", "LLMs"],
  },
  {
    slug: "llm-inference",
    series: "LLM inference from scratch · Part 2",
    title: "LLM inference explained: prefill, decode and the KV cache",
    description:
      "What a language model does between reading your prompt and writing the next token, worked by hand on a three-word example and then scaled up to a 7B model.",
    date: "2026-12-13",
    dateLabel: "December 13, 2026",
    tags: ["LLM inference", "KV cache", "GPUs"],
  },
];
