import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import { M } from "../components/math";
import Term from "../components/Term";
import { CL } from "../components/kit";
import CacheFig from "./CacheFig";
import * as code from "./code";
import { POSTS } from "../posts";
import { JsonLd, postJsonLd, postMetadata } from "../../lib/seo";

const post = POSTS.find((p) => p.slug === "tiny-decoder-kv-cache")!;
const prereq = POSTS.find((p) => p.slug === "transformer-basics")!;

export const metadata: Metadata = postMetadata(post);

const q = (s: string) => <span style={{ color: CL.q }}>{s}</span>;
const k = (s: string) => <span style={{ color: CL.k }}>{s}</span>;
const v = (s: string) => <span style={{ color: CL.v }}>{s}</span>;

// Code and program output, in a dark block. The text comes from code.ts, which is cut from the script that was run.
function Code({ children, output = false, label }: { children: string; output?: boolean; label?: string }) {
  return (
    <figure className="my-7 lg:-mx-12">
      {label && <figcaption className="mb-1.5 px-1 font-sans text-[12px] uppercase tracking-[0.12em] text-premium-500">{label}</figcaption>}
      <pre className={`overflow-x-auto rounded-xl px-4 py-3.5 sm:px-5 sm:py-4 leading-[1.6] ${output ? "bg-[#1c1f27] border border-white/5" : "bg-[#111318]"}`}>
        <code className={`!bg-transparent !p-0 !rounded-none !text-[12.5px] font-mono ${output ? "!text-[#a7f3d0]" : "!text-[#e4e4e7]"}`}>{children}</code>
      </pre>
    </figure>
  );
}

const T = {
  layernorm: (
    <>
      Rescales the 64 numbers of one token to mean 0 and variance 1, then applies a learned scale γ and shift β.
      <span className="block mt-2"><M>{String.raw`\operatorname{LayerNorm}(x) = \frac{x - \mu}{\sqrt{\sigma^2 + \epsilon}} \odot \gamma + \beta`}</M></span>
    </>
  ),
  gelu: (
    <>
      Gaussian Error Linear Unit. Passes large positive inputs almost unchanged and pushes negative ones toward 0.{" "}
      <M>{String.raw`\Phi`}</M> is the standard normal CDF.
      <span className="block mt-2"><M>{String.raw`\operatorname{GELU}(x) = x\,\Phi(x)`}</M></span>
    </>
  ),
  flop: (
    <>
      Floating-point operation: one multiply or one add. Multiplying an <M>m \times k</M> matrix by a{" "}
      <M>k \times n</M> matrix takes <M>m\,n\,k</M> multiplies and about as many adds, so it counts as{" "}
      <M>{String.raw`2\,m\,n\,k`}</M> FLOPs. MFLOP means a million FLOPs.
    </>
  ),
  greedy: <>Greedy decoding: at every step, take the token with the highest score (argmax) instead of sampling one at random. Same input, same output, which makes it easy to compare two generators.</>,
};

export default function Post() {
  return (
    <article className="post">
      <JsonLd data={postJsonLd(post, { about: ["Transformer (machine learning model)", "PyTorch", "KV cache", "Large language model"], prerequisite: prereq })} />
      <header className="mb-10">
        <a href="/blog" className="text-sm text-premium-500 hover:text-premium-900 transition-colors">← Blog</a>
        <p className="series">{post.series}</p>
        <h1>{post.title}</h1>
        <p className="byline">Dhruv Grover · {post.dateLabel}</p>
      </header>

      <aside className="tldr" aria-label="In short">
        <p className="text-[12px] uppercase tracking-[0.14em] text-premium-500 mb-2">In short</p>
        <ul>
          <li>A working decoder-only transformer fits in under 100 lines of PyTorch: 2 blocks, 4 attention heads of 16 numbers, width 64, 110,720 parameters.</li>
          <li>Without a cache, generating N tokens after an n-token prompt pushes N·n + N(N−1)/2 token positions through the model. Keeping every earlier token&apos;s keys and values (the KV cache) cuts that to n + N − 1.</li>
          <li>The cache needs three changes: attention puts the stored keys and values in front of the new ones, positions start after the cached tokens, and the loop feeds in only the newest token. Queries are never stored.</li>
          <li>The cache costs memory: here 1 KB per token (2 layers × 2 × 4 heads × 16 numbers × 4 bytes), 128 KB at the full 128-token context.</li>
        </ul>
      </aside>

      <aside className="prereq">
        <p className="text-[12px] uppercase tracking-[0.14em] text-premium-500 mb-1.5">Prerequisite</p>
        <p>
          This post turns the ideas of <a href={`/blog/${prereq.slug}`}>{prereq.title}</a> into code: queries, keys and
          values, heads, <M>{"W_O"}</M>, residuals and the causal mask. If those words are new, read that one first.
        </p>
      </aside>

      <p>
        Everything below is one Python file that I ran on a laptop CPU, and the outputs are copied from that run. You can <a href={`/blog/${post.slug}/tiny_decoder.py`}>download the whole script</a>.
      </p>

      <h2>What are we building?</h2>
      <p>
        A decoder-only transformer, the same shape as GPT-2, at toy size. Each token is one character, so there&apos;s
        no tokenizer to explain. These are the sizes:
      </p>
      <div className="overflow-x-auto">
        <table>
          <thead><tr><th>Name in code</th><th>Meaning</th><th>Value</th></tr></thead>
          <tbody>
            <tr><td><code>vocab_size</code></td><td>distinct characters in the training text</td><td>23</td></tr>
            <tr><td><code>d_model</code></td><td>numbers per token vector</td><td>64</td></tr>
            <tr><td><code>n_heads</code></td><td>attention heads</td><td>4, of 64 / 4 = 16 numbers each</td></tr>
            <tr><td><code>n_layers</code></td><td>decoder blocks</td><td>2</td></tr>
            <tr><td><code>context</code></td><td>longest sequence</td><td>128 tokens</td></tr>
            <tr><td></td><td>FFN hidden width</td><td>4 × 64 = 256</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        The sizes are small on purpose. Every shape fits on one line when printed, and the whole script (training
        included) runs in under two minutes on one CPU thread. It still has more than one head and more than one layer,
        so the cache has every dimension a real one has. The weights start random. A short training run later makes
        the samples readable, but none of the mechanics depend on it.
      </p>
      <Code label="Data and sizes">{code.data}</Code>
      <p>
        <code>text_to_ids</code> turns a string into a list of IDs, one per character, and <code>ids_to_text</code>{" "}
        turns IDs back into text. The text has 23 distinct characters (20 letters, space, period and comma), so the
        vocabulary is 23.
      </p>

      <h2>What does attention look like in code?</h2>
      <p>
        One class, about 30 lines of code, with a comment above each line giving its shape. It computes queries, keys and values, splits them into heads, scores every query
        against every key, masks the future, and mixes the values. Ignore the <code>past</code> lines for now; they are
        the cache, and they do nothing when <code>past</code> is <code>None</code>.
      </p>
      <Code label="Attention">{code.attention}</Code>
      <p>
        PyTorch works on arrays of numbers called tensors, and the comments give their shapes. <code>B</code> is how
        many sequences run side by side (1 when generating, 32 when training), <code>T</code> the number of tokens fed
        in, and <code>C</code> = 64 the width.
      </p>
      <ul>
        <li>
          <code>self.qkv</code> is <M>{"W_Q"}</M>, <M>{"W_K"}</M> and <M>{"W_V"}</M> stored as one 64 × 192 matrix, so a
          single multiply gives all three. <code>split</code> cuts the result into {q("q")}, {k("k")} and {v("v")}, each
          (B, T, 64).
        </li>
        <li>
          <code>view</code> and <code>transpose</code> only reshape. Numbers 0 to 15 of each vector go to head 1,
          16 to 31 to head 2, and so on, giving (B, 4, T, 16). No new numbers are computed.
        </li>
        <li>
          <code>scores</code> is <M>{String.raw`\cq{Q}\ck{K}^\top/\sqrt{16}`}</M>, one score per (query, key) pair in
          each head: (B, 4, T, T).
        </li>
        <li>
          <code>allowed</code> is the causal mask. Without a cache, <code>T_all = T</code> and{" "}
          <code>tril(diagonal=0)</code> keeps the lower triangle, so for 3 tokens:
        </li>
      </ul>
      <M block>{String.raw`\text{allowed} = \begin{bmatrix} 1&0&0\\ 1&1&0\\ 1&1&1 \end{bmatrix} \qquad \text{row } i = \text{query } i,\ \text{column } j = \text{key } j`}</M>
      <ul>
        <li>
          <code>~allowed</code> flips true and false, so <code>masked_fill</code> writes <M>{String.raw`-\infty`}</M>{" "}
          wherever a key is not allowed. Since <M>{String.raw`e^{-\infty} = 0`}</M>, token 1 puts all its weight on
          itself and token 2 splits it between tokens 1 and 2.
        </li>
        <li>
          <code>weights @ v</code> blends the values, <code>reshape</code> glues the 4 heads back into 64 numbers, and{" "}
          <code>self.out</code> is <M>{"W_O"}</M>, which mixes the heads.
        </li>
      </ul>
      <p>
        It returns the output and <code>(k, v)</code>. Nobody uses the second part yet.
      </p>

      <h2>What does a block add?</h2>
      <p>
        A block wraps attention and a feed-forward network (FFN) in normalization and residual adds, exactly the
        formula <M>{String.raw`H = X + \operatorname{Attention}(\operatorname{Norm}(X)),\ X' = H + \operatorname{FFN}(\operatorname{Norm}(H))`}</M>.
      </p>
      <Code label="Block">{code.block}</Code>
      <p>
        The norm is <Term tip={T.layernorm}>LayerNorm</Term> and comes before each sublayer (pre-norm). The FFN widens
        each token from 64 to 256 numbers, applies <Term tip={T.gelu}>GELU</Term>, and narrows back to 64. The two{" "}
        <code>x = x + ...</code> lines are the residual stream: each sublayer adds a change instead of replacing the
        vector.
      </p>
      <p>
        These are GPT-2&apos;s choices. Llama uses RMSNorm, SwiGLU and rotary positions instead, which changes a few
        lines but not how the cache works.
      </p>

      <h2>How do the blocks become a model?</h2>
      <p>
        Embed the characters, add a position vector, run the blocks in order, normalize once more, and project to one
        score per vocabulary entry. Those scores are called <em>logits</em>; softmax turns them into probabilities.
      </p>
      <Code label="Model">{code.model}</Code>
      <p>
        <code>lm_head</code> (language-model head) is that last projection; it has nothing to do with attention heads.
        Positions are a learned table with one 64-number row per position, 0 to 127, the way GPT-2 does it. Ignore the{" "}
        <code>cache</code> branch for now: without a cache, <code>start</code> is 0 and the positions are simply 0, 1,
        ..., T − 1.
      </p>
      <p>
        The parameters add up to 110,720: the character table (23 × 64 = 1,472), the position table (128 × 64 =
        8,192), each block (49,728: attention&apos;s 16,384 with no biases, the FFN&apos;s 33,088 including its 320
        biases, and two norms of 128), the final norm (128) and the output layer (64 × 23 = 1,472). A quick look at the
        shapes, on the untrained model:
      </p>
      <Code label="Shapes">{code.shapes}</Code>
      <Code output label="Output">{`vocab size: 23
parameters: 110720
input: (1, 7) logits: (1, 7, 23)`}</Code>
      <p>
        Seven characters in, seven rows of 23 logits out: every position predicts the character after it.
      </p>

      <h2>How does generation work without a cache?</h2>
      <p>
        Run the model on the whole sequence, take the last row of logits, pick the best character, append it, and
        repeat. Picking the best one every time is called <Term tip={T.greedy}>greedy decoding</Term>.
      </p>
      <Code label="Generate, no cache">{code.noCache}</Code>
      <p>
        <code>@torch.no_grad()</code> tells PyTorch not to record what it would need for training, since we only run
        the model forward. <code>logits[:, -1]</code> is the last row, <code>argmax</code> picks its highest score, and{" "}
        <code>keepdim=True</code> keeps the result shaped (1, 1) so it can be glued onto <code>ids</code>.
      </p>
      <p>
        Now count the work. With a 7-character prompt, pass 1 runs 7 positions through both layers, pass 2 runs 8,
        pass 3 runs 9. For 12 new characters that is <M>{"7 + 8 + \\dots + 18 = 150"}</M> positions. In general, with
        a prompt of <M>n</M> tokens and <M>N</M> new ones:
      </p>
      <M block>{String.raw`\text{positions run} = \sum_{i=0}^{N-1} (n + i) = N\,n + \frac{N(N-1)}{2}`}</M>
      <p>
        The <M>{"N^2"}</M> term is the waste. Thanks to the causal mask, appending a token can&apos;t change any earlier
        token&apos;s vectors, in any layer, so every pass after the first recomputes old keys and values that come out
        the same.
      </p>

      <h2>What changes when we add a KV cache?</h2>
      <p>
        Three things: attention keeps the old keys and values, positions continue where they left off, and the loop
        feeds in only the newest token. First, the lines in <code>Attention.forward</code> that were skipped:
      </p>
      <Code label="Attention: keep the old keys and values">{code.cacheLines}</Code>
      <p>
        <code>past</code> holds this layer&apos;s keys and values from all earlier tokens, shape (1, 4, T_past, 16).
        The new token&apos;s {k("k")} and {v("v")} are glued on at the end along the token axis (<code>dim=2</code>), so
        the new {q("query")} is scored against every key so far. The method returns the longer <code>(k, v)</code>,
        which becomes the cache for the next pass. Each of the 2 layers keeps its own.
      </p>
      <p>The mask also needs an offset, because query rows and key columns no longer line up:</p>
      <Code label="Attention: the mask">{code.maskLines}</Code>
      <p>
        In the mask, rows are queries (the tokens asking) and columns are keys (the tokens they may look at); 1 means
        allowed. Without a cache the rows and columns are the same tokens, so <code>tril(diagonal=0)</code> gives the
        square triangle shown earlier: row 0 is token 0, row 1 is token 1, and each sees itself and everything before.
      </p>
      <p>
        With a cache they stop lining up. Say &ldquo;the cat&rdquo; (7 characters, positions 0 to 6) is in the cache
        and one new character sits at position 7. Now there is <strong>1 row</strong> (only the new token asks) and{" "}
        <strong>8 columns</strong> (7 cached keys plus its own). It is the newest token, so it should see all 8. But{" "}
        <code>tril(diagonal=0)</code> assumes row 0 is token 0 and keeps only the first column:
      </p>
      <M block>{String.raw`\begin{array}{r|cccccccc} \text{keys} & \texttt{t} & \texttt{h} & \texttt{e} & \text{␣} & \texttt{c} & \texttt{a} & \texttt{t} & \text{␣ (new)} \\ \hline \text{diagonal}=0 & 1&0&0&0&0&0&0&0 \\ \text{diagonal}=7 & 1&1&1&1&1&1&1&1 \end{array}`}</M>
      <p>
        <code>diagonal=k</code> slides the cut-off <M>k</M> columns to the right. Sliding it by the number of cached
        tokens, <M>{String.raw`T_{\text{all}} - T = 8 - 1 = 7`}</M>, puts the row back at its real position. In
        general the new tokens are the last <M>T</M> of the <M>{String.raw`T_{\text{all}}`}</M> keys, so new token{" "}
        <M>i</M> is really token <M>{String.raw`T_{\text{all}} - T + i`}</M> and sees keys 0 to that. Without a cache{" "}
        <M>{String.raw`T_{\text{all}} = T`}</M>, the offset is 0, and the mask is the plain triangle. Second, positions
        in <code>TinyDecoder.forward</code>:
      </p>
      <Code label="Model: positions">{code.posLines}</Code>
      <p>
        <code>start</code> is how many tokens are already cached, read off layer 0&apos;s keys (dimension 2 is the
        token axis). Without it, the token at position 7 would be fed in alone and get position 0&apos;s embedding.
        Third, the loop:
      </p>
      <Code label="Generate, with cache">{code.withCache}</Code>
      <p>
        The first call is <em>prefill</em>: the whole prompt goes through once and fills the cache. After that, each
        call gets one token and the cache. The <code>if</code> skips one pass at the end whose result nobody would
        use. The count drops to <M>{"n + N - 1"}</M> positions: 7 + 11 = 18 for 12 new characters, against 150.
        Printing the cache after the prompt and after one more character:
      </p>
      <Code label="Helper">{code.showCache}</Code>
      <Code label="The cache grows">{code.cachePreview}</Code>
      <Code output label="Output">{`layers: 2, k and v per layer: (1, 4, 7, 16)
logits for the new token: (1, 1, 23)
layers: 2, k and v per layer: (1, 4, 8, 16)`}</Code>
      <p>
        Why store {k("keys")} and {v("values")} but not {q("queries")}? When token 9 is the new token, attention needs
        its query <M>{String.raw`\cq{q_9}`}</M>, the keys <M>{String.raw`\ck{k_1}`}</M> to <M>{String.raw`\ck{k_9}`}</M>{" "}
        and the values <M>{String.raw`\cv{v_1}`}</M> to <M>{String.raw`\cv{v_9}`}</M>. Queries{" "}
        <M>{String.raw`\cq{q_1}`}</M> to <M>{String.raw`\cq{q_8}`}</M> are never read again: each one produced its own
        token&apos;s output in the pass where that token was new, and the mask means that output can&apos;t change.
      </p>

      <CacheFig />

      <p>
        The figure uses the real 12 characters the model wrote after a short training run (it is in the script). Drag to pass 12: the top panel is a triangle of
        150 squares, the bottom one is the 7-square prompt plus a diagonal of single squares, 18 in total. The cache
        itself grows by exactly 1 KB per token: <M>{String.raw`2\ \text{layers} \times 2 \times 4\ \text{heads} \times 16 \times 4\ \text{bytes} = 1{,}024\ \text{bytes}`}</M>,
        since the script uses 32-bit floats (4 bytes each).
      </p>

    </article>
  );
}
