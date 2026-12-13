import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import { M } from "../components/math";
import { CL } from "../components/kit";
import GenerationFig from "./GenerationFig";
import AttentionFig from "./AttentionFig";
import ReuseFig from "./ReuseFig";
import RooflineFig from "./RooflineFig";
import { POSTS } from "../posts";
import { JsonLd, postJsonLd, postMetadata } from "../../lib/seo";

const post = POSTS.find((p) => p.slug === "llm-inference")!;

export const metadata: Metadata = postMetadata(post);

const q = (s: string) => <span style={{ color: CL.q }}>{s}</span>;
const k = (s: string) => <span style={{ color: CL.k }}>{s}</span>;
const v = (s: string) => <span style={{ color: CL.v }}>{s}</span>;

export default function Post() {
  return (
    <article className="post">
      <JsonLd data={postJsonLd(post, { about: ["LLM inference", "KV cache", "Transformer (machine learning model)", "GPU memory bandwidth"], prerequisite: POSTS.find((x) => x.slug === "transformer-basics"), partOf: "LLM inference from scratch" })} />
      <header className="mb-10">
        <a href="/blog" className="text-sm text-premium-500 hover:text-premium-900 transition-colors">← Blog</a>
        <p className="series">{post.series}</p>
        <h1>{post.title}</h1>
        <p className="dek">{post.description}</p>
        <p className="byline">Dhruv Grover · {post.dateLabel}</p>
      </header>

      <aside className="tldr" aria-label="In short">
        <p className="text-[12px] uppercase tracking-[0.14em] text-premium-500 mb-2">In short</p>
        <ul>
          <li>Prefill runs the whole prompt through the model in one pass. It is compute-bound and sets the time to first token.</li>
          <li>Decode generates one token per step. It is memory-bound: every step reads all the weights (14 GB for a 7B model in fp16) to do one token of math.</li>
          <li>The KV cache stores every token’s keys and values at every layer so decode never recomputes them. Queries are not cached because no later token needs them.</li>
          <li>KV cache size per token = 2 × layers × KV heads × head dim × bytes, about 0.5 MB for Llama-2-7B. Batching shares weight reads across users but not cache reads.</li>
        </ul>
      </aside>

      <aside className="prereq">
        <p className="text-[12px] uppercase tracking-[0.14em] text-premium-500 mb-1.5">Prerequisite</p>
        <p>
          This post assumes you know what queries, keys and values are and what a decoder block does. If not, start
          with <a href="/blog/transformer-basics">Part 1: {POSTS[0].title}</a>.
        </p>
      </aside>

      <p>
        I kept mixing up prefill, decode and the KV cache. What finally fixed it was working through a tiny example by
        hand, so that&apos;s what this post does. The figures are live, so tap and drag them as you read.
      </p>

      <h2>The prefix</h2>
      <p>
        A language model writes one token at a time. Each new token depends on everything before it: the system prompt,
        the chat so far, your message. That sequence is the prefix.
      </p>
      <p>
        Serving a request happens in two phases. <em>Prefill</em> runs the whole prompt through the model in one go.{" "}
        <em>Decode</em> then produces the output one token at a time. The KV cache is what prefill leaves behind, so
        decode doesn&apos;t have to redo that work.
      </p>

      <GenerationFig />

      <h2>One layer, with shapes</h2>
      <p>
        A quick recap of Part 1, since every step below refers back to it. Every layer runs the same steps. Here they
        are for a prompt of <M>n</M> tokens. Llama-2-7B sizes: width{" "}
        <M>{"d = 4096"}</M>, <M>{"h = 32"}</M> heads of size <M>{"d_k = d/h = 128"}</M>, FFN width{" "}
        <M>{"d_{ff} = 11{,}008"}</M>, and <M>{"L = 32"}</M> layers.
      </p>
      <M block>{String.raw`\begin{aligned}
\cq{Q} = XW_Q,\quad \ck{K} = XW_K,\quad \cv{V} = XW_V \;&\in \mathbb{R}^{n\times d} && \text{split into } h \text{ heads of size } d_k\\[2pt]
S = \cq{Q}\,\ck{K}^{\top} / \sqrt{d_k} \;&\in \mathbb{R}^{n\times n} && \text{one score per pair of tokens}\\[2pt]
A = \operatorname{softmax}(S + \text{mask}) \;& && \text{each row sums to 1}\\[2pt]
O = A\,\cv{V}\,W_O \;&\in \mathbb{R}^{n\times d} && \text{heads merged, then projected}\\[2pt]
H = X + O, \qquad X' = H + \operatorname{FFN}(H) \;& && \text{residuals (norms left out)}
\end{aligned}`}</M>
      <p>
        The mask goes after <M>{String.raw`\cq{Q}\ck{K}^\top`}</M> and before the softmax. It&apos;s a rule about pairs
        (token <M>i</M> may not look at token <M>{"j > i"}</M>), and pairs only exist once you have the{" "}
        <M>{String.raw`n \times n`}</M> score matrix. Adding <M>{String.raw`-\infty`}</M> works because{" "}
        <M>{String.raw`e^{-\infty} = 0`}</M>. Setting the score to 0 wouldn&apos;t, since <M>{"e^0 = 1"}</M> still gets weight.
      </p>
      <p>Attention moves information between tokens. The FFN then works on each token on its own:</p>
      <M block>{String.raw`\operatorname{FFN}(x) = \operatorname{GELU}(x W_1)\, W_2, \qquad W_1 \in \mathbb{R}^{d \times d_{ff}},\; W_2 \in \mathbb{R}^{d_{ff} \times d}`}</M>
      <p>
        The nonlinearity has to be there. Without it, two matrix multiplies collapse into one:{" "}
        <M>{"(xW_1)W_2 = x(W_1W_2)"}</M>. Widening to <M>{"d_{ff}"}</M> gives the layer more units to detect patterns
        before it squeezes back down to <M>d</M>. The FFN holds about two thirds of the model&apos;s parameters. Llama
        uses SwiGLU, a gated version of the same idea.
      </p>

      <h2>Attention on a three-word prompt</h2>
      <p>
        Here&apos;s a version small enough to do by hand: <M>{"d = 4"}</M>, one head with <M>{"d_k = 2"}</M>, and the
        prompt &ldquo;I love cats&rdquo;. The vectors are 2D, so you can draw them.
      </p>

      <AttentionFig />

      <p>
        Take &ldquo;love&rdquo;. Its query {q("q₂ = [0, 2]")} points the same way as {k("k₁ = [0, 2]")}, so that score is{" "}
        <M>{String.raw`4/\sqrt{2} = 2.83`}</M>. Against its own key {k("k₂ = [2, 0]")} it gets 0. The mask hides
        &ldquo;cats&rdquo;. Softmax turns <M>{"[2.83,\\ 0]"}</M> into <M>{"[0.94,\\ 0.06]"}</M>, so the output is
        mostly the value of &ldquo;I&rdquo;: <M>{"o_2 = [0.94,\\ 0.06]"}</M>.
      </p>

      <h2>Why the cache keeps K and V, not Q</h2>
      <p>
        Switch the figure to decode. Token 4 needs its own query, plus every earlier key and value. The earlier queries
        don&apos;t show up anywhere.
      </p>
      <p>
        The mask is the reason. A token never attends to tokens after it, so once its output is computed it never
        changes, and its query has nothing left to do. Its {k("key")} and {v("value")} are different: every later token
        reads them. So the server stores K and V for every token at every layer, and drops Q.
      </p>
      <p>
        Prefill and the KV cache aren&apos;t the same kind of thing. Prefill is a phase: it computes the cache.
        The cache is the data. Each decode step reads all of it and adds one row.
      </p>

      <h2>Why decode is slow even with the cache</h2>
      <p>
        The cache saves you from recomputing old keys and values. It doesn&apos;t save you from the weights. Token 4
        still passes through every layer (<M>{"W_Q, W_K, W_V, W_O"}</M>, the FFN) and then the output head. That&apos;s
        all 7 billion parameters.
      </p>
      <p>
        Those weights sit in GPU memory. The math units can only work on what&apos;s on the chip, which holds tens of
        megabytes, so every forward pass streams all 14 GB through again. Each weight costs 2 bytes to move in fp16 and
        2 FLOPs (a multiply and an add) for each token that uses it. If <M>n</M> tokens share one trip, you get{" "}
        <M>n</M> FLOPs per byte.
      </p>

      <ReuseFig />

      <M block>{String.raw`t_{\text{read}} = \frac{7{\times}10^9 \times 2\ \text{B}}{2{\times}10^{12}\ \text{B/s}} = 7\ \text{ms}
\qquad
t_{\text{math}} = \frac{2 \times 7{\times}10^9 \times n}{312{\times}10^{12}\ \text{FLOP/s}} \approx 0.045\,n\ \text{ms}`}</M>
      <p>
        With <M>{"n = 1"}</M> (decode), reading takes 7 ms and the math takes 0.045 ms. The GPU spends about 99% of the
        step waiting. That&apos;s what memory-bound means. With <M>{"n = 1000"}</M> (prefill), the math takes 45 ms and
        the read hides behind it. That&apos;s compute-bound, and about 100 times cheaper per token.
      </p>
      <p>
        So a 1000-token prompt with 100 output tokens takes about 45 ms to the first token, then about 7 ms for each of
        the other 99. That&apos;s roughly 740 ms in total. Prefill sets the time to first token. Decode sets the speed
        after that.
      </p>

      <h2>How big the cache gets</h2>
      <M block>{String.raw`\text{bytes per token} = \underbrace{2}_{\ck{K},\,\cv{V}} \times L \times h_{kv} \times d_k \times \text{bytes per number}`}</M>
      <p>
        For Llama-2-7B in fp16 that&apos;s <M>{String.raw`2 \times 32 \times 32 \times 128 \times 2 = 524{,}288`}</M>{" "}
        bytes, about 0.5 MB per token. A 4096-token context comes to 2 GB, for one user. Llama-3-8B uses grouped-query
        attention, with 8 KV heads instead of 32, which brings it down to 128 KB per token.
      </p>

      <h2>Batching</h2>
      <p>
        Batching runs many users&apos; decode steps in one pass. With 64 users there are 64 rows, so each weight read now
        does 64 tokens of work. The cache doesn&apos;t share like that. User 5&apos;s query only reads user 5&apos;s keys
        and values, so cache reads grow with both batch size and context length.
      </p>
      <p>
        With 64 users at 500 tokens of context on an A100, one step reads 14 GB of weights (7 ms) and about 16 GB of
        cache (8 ms). You get 64 tokens in about 15 ms instead of 1 token in 7 ms: around 30 times the throughput, with
        each user waiting about twice as long per token. Push the batch slider and watch the decode dot climb the roof.
      </p>

      <RooflineFig />

      <p>
        Servers like vLLM and SGLang also mix the two phases. Continuous batching lets requests join and leave at any
        step. Chunked prefill splits a long prompt into pieces and runs them next to other users&apos; decode tokens, so
        one big prompt doesn&apos;t stall everyone else. Prefix caching keeps the KV cache of a shared prompt, such as a
        system prompt, so the next request with the same prefix skips that part of prefill.
      </p>

      <h2>Summary</h2>
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr><th /><th>Prefill</th><th>Decode</th></tr>
          </thead>
          <tbody>
            <tr><td>Tokens per pass</td><td>the whole prompt</td><td>1 per user</td></tr>
            <tr><td>Main operation</td><td>matrix × matrix</td><td>vector × matrix</td></tr>
            <tr><td>Limited by</td><td>compute</td><td>memory reads: weights, then KV cache</td></tr>
            <tr><td>Sets</td><td>time to first token</td><td>time per output token</td></tr>
            <tr><td>KV cache</td><td>writes it</td><td>reads all of it, adds one row</td></tr>
          </tbody>
        </table>
      </div>
    </article>
  );
}
