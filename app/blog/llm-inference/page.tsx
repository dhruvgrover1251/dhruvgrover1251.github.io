import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import { M } from "../components/math";
import { CL } from "../components/kit";
import GenerationFig from "./GenerationFig";
import AttentionFig from "./AttentionFig";
import ReuseFig from "./ReuseFig";
import RooflineFig from "./RooflineFig";
import GqaFig from "./GqaFig";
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
      <JsonLd data={postJsonLd(post, { about: ["LLM inference", "KV cache", "Transformer (machine learning model)", "GPU memory bandwidth"], prerequisite: POSTS.find((x) => x.slug === "transformer-basics"),  })} />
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
          with <a href="/blog/transformer-basics">{POSTS[0].title}</a>.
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
        A quick recap of the transformer post, since every step below refers back to it. Every layer runs the same steps. Here they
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
        Here&apos;s a version small enough to do by hand, with the prompt &ldquo;I love cats&rdquo; and one more token
        that comes later in decode. To keep it that small, it makes some assumptions:
      </p>
      <ul>
        <li>Each token is a vector of 4 numbers (<M>{"d = 4"}</M>) instead of 4,096.</li>
        <li>
          One head, and queries, keys and values have 2 numbers each (<M>{"d_k = 2"}</M>), so every one of them can be
          drawn as an arrow on a flat plane. The scale is therefore <M>{String.raw`1/\sqrt{2}`}</M>.
        </li>
        <li>
          The numbers are made up. In a real model the embeddings and the three matrices are learned. Here they&apos;re
          picked so the arithmetic is easy and the result is easy to read.
        </li>
        <li>No RoPE and no normalization, so position plays no part. Only the causal mask cares about order.</li>
      </ul>
      <p>The token vectors and the three matrices:</p>
      <M block>{String.raw`\begin{aligned}
x_{\text{I}} &= [1,0,1,0] & x_{\text{love}} &= [0,1,0,1] & x_{\text{cats}} &= [1,1,0,0] & x_{4} &= [1,0,0,0]
\end{aligned}`}</M>
      <M block>{String.raw`W_Q = \begin{bmatrix} 1&0\\0&1\\1&0\\0&1 \end{bmatrix} \qquad
W_K = \begin{bmatrix} 0&1\\1&0\\0&1\\1&0 \end{bmatrix} \qquad
W_V = \begin{bmatrix} 1&0\\0&1\\0&0\\0&0 \end{bmatrix}`}</M>
      <p>
        Multiplying each token by each matrix (<M>{String.raw`\cq{q} = xW_Q`}</M>, and so on) gives every token its
        query, key and value. For example <M>{String.raw`x_{\text{love}}W_Q = [0{+}0{+}0{+}0,\ 0{+}1{+}0{+}1] = [0, 2]`}</M>.
      </p>
      <div className="overflow-x-auto">
        <table>
          <thead><tr><th>Token</th><th>{q("query q")}</th><th>{k("key k")}</th><th>{v("value v")}</th></tr></thead>
          <tbody>
            <tr><td>1 &ldquo;I&rdquo;</td><td>[2, 0]</td><td>[0, 2]</td><td>[1, 0]</td></tr>
            <tr><td>2 &ldquo;love&rdquo;</td><td>[0, 2]</td><td>[2, 0]</td><td>[0, 1]</td></tr>
            <tr><td>3 &ldquo;cats&rdquo;</td><td>[1, 1]</td><td>[1, 1]</td><td>[1, 1]</td></tr>
            <tr><td>4 (decode)</td><td>[1, 0]</td><td>[0, 1]</td><td>[1, 0]</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        The figure then does the three steps of attention for one token at a time: score its query against every key,
        turn the scores into weights with softmax, and add up the values using those weights. Pick a token at the top.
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
        A GPU is one package with two parts. In the middle is the compute chip, where the math units are (an A100 has
        432 tensor cores spread over 108 blocks called SMs). Around it sit stacks of memory called HBM, 80 GB on an
        A100, and that&apos;s where the 14 GB of weights live. The math units can only work on data that&apos;s already
        on the compute chip, and the chip&apos;s own fast memory holds only tens of megabytes. So every forward pass
        streams all 14 GB from HBM onto the chip again. Each weight costs 2 bytes to move in fp16 and
        2 FLOPs (a multiply and an add) for each token that uses it. If <M>n</M> tokens share one trip, you get{" "}
        <M>n</M> FLOPs per byte.
      </p>
      <p>
        The key point is that the read doesn&apos;t depend on <M>n</M>. Take one matrix, <M>{"W_Q"}</M>: 4,096 × 4,096
        numbers, 33.5 MB in fp16. To process one token, the GPU loads those 33.5 MB onto the chip and multiplies one
        row by them. To process 1,000 tokens, it loads the same 33.5 MB once and multiplies all 1,000 rows by them while
        they&apos;re there. The weights are the same for every token, so there&apos;s nothing extra to fetch. The math
        is 1,000 times bigger. The read barely changes: only the token rows themselves are new, 1,000 × 4,096 numbers,
        about 8 MB, small next to the weights.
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
        <M>{"h_{kv}"}</M> is the number of heads that have their own keys and values. In Llama-2-7B every one of the 32
        heads has its own, so <M>{"h_{kv} = 32"}</M>. In fp16 that&apos;s{" "}
        <M>{String.raw`2 \times 32 \times 32 \times 128 \times 2 = 524{,}288`}</M> bytes, about 0.5 MB per token. A
        4096-token context comes to 2 GB, for one user.
      </p>
      <p>
        Newer models shrink this with <em>grouped-query attention</em> (GQA). The heads still each have their own
        queries, so each head still makes its own attention pattern. But they&apos;re put in groups, and all the heads
        in a group share one set of keys and values. Llama-3-8B has 32 query heads in 8 groups of 4, so it computes and
        caches only 8 sets of keys and values per layer instead of 32:
      </p>

      <GqaFig />

      <M block>{String.raw`2 \times 32 \times \underbrace{8}_{h_{kv}} \times 128 \times 2 = 128\text{ KB per token}`}</M>
      <p>
        That&apos;s 4 times smaller, so the same GPU memory holds 4 times as many tokens of context, and each decode
        step reads 4 times less cache. The cost is a small drop in quality, since the heads in a group have to search the
        same keys and read the same values. The extreme version, one set of keys and values shared by all heads, is
        called multi-query attention.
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

      <p>
        The next figure is a <em>roofline plot</em>, the standard way to see this. Both axes are logarithmic, so each
        grid line is 10 times the one before. The x axis describes the job, not the GPU: how much math the job needs for
        each byte it has to read from memory. It&apos;s a ratio, with no time in it: about 1 FLOP per byte for
        single-user decode, about 1,000 for a 1000-token prefill. The y axis is a speed: how many trillion FLOPs per
        second the GPU manages while running that job. The line is the ceiling. On the left it rises as{" "}
        <M>{String.raw`2\ \text{TB/s} \times x`}</M>, because the GPU can only do as much math as the bytes it has
        received allow: at <M>{"x = 1"}</M> that&apos;s 2 TFLOPS. It goes flat at 312 TFLOPS, the most the math units
        can do. Each dot is a workload, and its height is its speed. Decode sits at the bottom left, using under 1% of
        the A100&apos;s math. Prefill sits on the flat top.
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
