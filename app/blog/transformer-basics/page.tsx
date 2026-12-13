import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import { M } from "../components/math";
import { CL } from "../components/kit";
import LookupFig from "./LookupFig";
import RopeFig from "./RopeFig";
import BlockFig from "./BlockFig";
import ArchFig from "./ArchFig";
import { POSTS } from "../posts";
import { JsonLd, postJsonLd, postMetadata } from "../../lib/seo";

const post = POSTS.find((p) => p.slug === "transformer-basics")!;
const next = POSTS.find((p) => p.slug === "llm-inference")!;

export const metadata: Metadata = postMetadata(post);

const q = (s: string) => <span style={{ color: CL.q }}>{s}</span>;
const k = (s: string) => <span style={{ color: CL.k }}>{s}</span>;
const v = (s: string) => <span style={{ color: CL.v }}>{s}</span>;

export default function Post() {
  return (
    <article className="post">
      <JsonLd data={postJsonLd(post, { about: ["Transformer (machine learning model)", "Attention mechanism", "Large language model", "Rotary position embedding"], prerequisite: undefined, partOf: "LLM inference from scratch" })} />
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
          <li>An LLM like GPT or Llama is the decoder half of a transformer, stacked many times (32 layers in Llama-2-7B).</li>
          <li>Each token becomes a vector. In every layer, attention lets it pull information from earlier tokens, and a feed-forward network transforms it on its own.</li>
          <li>Attention gives each token a query (what it looks for), a key (what it offers) and a value (what it hands over). The output is softmax(QKᵀ/√d_k + mask)·V.</li>
          <li>Encoders (BERT) let every token see every other token. Decoders (GPT, Llama) use a causal mask so a token only sees earlier ones, which is what lets them predict the next token.</li>
        </ul>
      </aside>

      <p>
        This is part 1 of two. Part 2 is about how LLMs generate text quickly: prefill, decode and the KV cache. None of
        that makes sense without knowing what&apos;s inside the model, so this part builds it up from scratch. We follow a
        sentence from the moment it&apos;s split into tokens to the moment the model picks the next word, and stop at every
        step to say what it does and why it&apos;s there.
      </p>

      <h2>Where the transformer comes from</h2>
      <p>
        The transformer was introduced in 2017 in the paper &ldquo;Attention Is All You Need&rdquo;, for machine
        translation. It had two halves. An <em>encoder</em> read the source sentence, and a <em>decoder</em> wrote the
        translation, a word at a time. Both halves were stacks of the same kind of block.
      </p>
      <p>
        LLMs like GPT and Llama keep only the decoder half and stack it many times: 32 blocks in Llama-2-7B. So most of
        this post is about the decoder block. Near the end we come back to the encoder and the original two-part design,
        and see exactly how they differ.
      </p>
      <p>Llama-2-7B is the running example throughout. Its sizes:</p>
      <div className="overflow-x-auto">
        <table>
          <thead><tr><th>Symbol</th><th>Meaning</th><th>Llama-2-7B</th></tr></thead>
          <tbody>
            <tr><td><M>n</M></td><td>tokens in the input</td><td>up to 4,096</td></tr>
            <tr><td><M>V</M></td><td>vocabulary size</td><td>32,000</td></tr>
            <tr><td><M>d</M></td><td>model width: numbers per token vector</td><td>4,096</td></tr>
            <tr><td><M>h</M></td><td>attention heads</td><td>32</td></tr>
            <tr><td><M>{"d_k = d/h"}</M></td><td>width of one head</td><td>128</td></tr>
            <tr><td><M>{"d_{ff}"}</M></td><td>FFN hidden width</td><td>11,008</td></tr>
            <tr><td><M>L</M></td><td>layers (blocks)</td><td>32</td></tr>
          </tbody>
        </table>
      </div>

      <h2>Step 1: text becomes vectors</h2>
      <p>
        A tokenizer splits text into pieces from a fixed vocabulary. Common words are one piece, and rarer words are split
        into a few. Each piece has an ID, so &ldquo;I love cats&rdquo; becomes three integers, something like{" "}
        <M>{"[40,\\ 1842,\\ 11875]"}</M>. The exact numbers depend on the tokenizer.
      </p>
      <p>
        The model can&apos;t do math on IDs, so it looks each one up in an embedding table <M>{String.raw`E \in \mathbb{R}^{V \times d}`}</M>:
        one row of 4,096 numbers per vocabulary entry.
      </p>
      <M block>{String.raw`X = E[\text{ids}] \in \mathbb{R}^{n \times d}`}</M>
      <p>
        The table is learned during training. Tokens used in similar ways end up with similar rows. Each row of{" "}
        <M>X</M> is the start of that token&apos;s <em>residual stream</em>. Think of it as the token&apos;s working
        memory: every layer reads from it and adds something back. At the end of the stack, the last token&apos;s stream
        is what predicts the next word.
      </p>

      <h2>Step 2: tell the model where each token is</h2>
      <p>
        Attention, the next step, compares every token with every other token, and it doesn&apos;t care about order on its
        own. Shuffle the input and each token gets the same result, just in a different place. &ldquo;Dog bites man&rdquo;
        and &ldquo;man bites dog&rdquo; would look the same. So position has to be put in explicitly.
      </p>
      <p>
        The original transformer added a fixed pattern of sines and cosines to each embedding. GPT-2 learned one vector per
        position. Llama uses <em>rotary position embeddings</em> (RoPE). RoPE leaves <M>X</M> alone and instead rotates
        each query and key by an angle proportional to its position. When a query at position <M>m</M> meets a key at
        position <M>n</M>, the rotations partly cancel, and the score depends only on the distance <M>m - n</M>.
      </p>

      <RopeFig />

      <p>
        A real model rotates 64 pairs of numbers in each 128-wide head, each pair at a different speed. Fast pairs notice
        small distances and slow pairs notice large ones.
      </p>

      <h2>Step 3: attention, or what Q, K and V are</h2>
      <p>
        A token on its own doesn&apos;t mean much. &ldquo;Bank&rdquo; could be a river or money, and &ldquo;it&rdquo;
        could be anything. Attention is how each token pulls in information from the other tokens. It works by giving
        every token three new vectors, each made from the token&apos;s own row by a learned matrix:
      </p>
      <M block>{String.raw`\cq{q} = x\,W_Q, \qquad \ck{k} = x\,W_K, \qquad \cv{v} = x\,W_V`}</M>
      <p>
        The {q("query")} says what this token is looking for. The {k("key")} says what this token offers, so that other
        tokens can find it. The {v("value")} is what this token hands over when another token picks it.
      </p>
      <p>
        If you&apos;ve used a Python dictionary, attention is a soft version of <code>d[query]</code>. A dictionary
        compares the query to each key, finds the one exact match and returns its value. Attention compares the query to
        every key with a dot product, turns all the scores into weights that add up to 1, and returns a weighted blend of
        all the values. Try it:
      </p>

      <LookupFig />

      <p>
        Why separate keys from values? Because what makes a token easy to find isn&apos;t the same as what it should
        contribute. Take &ldquo;The cat that I adopted last year sleeps all day.&rdquo; To make sense of
        &ldquo;sleeps&rdquo;, the model needs its subject. One way to picture it: the query of &ldquo;sleeps&rdquo; asks
        for a noun that can be a subject, the key of &ldquo;cat&rdquo; advertises exactly that, and the value of
        &ldquo;cat&rdquo; carries what &ldquo;sleeps&rdquo; actually needs (an animal, singular). Nobody writes these roles
        down. <M>{"W_Q"}</M>, <M>{"W_K"}</M> and <M>{"W_V"}</M> are learned, and whatever matching turns out to be useful
        for predicting text is what they end up doing.
      </p>
      <p>For all tokens at once, with the rows stacked into matrices:</p>
      <M block>{String.raw`\operatorname{Attention}(\cq{Q},\ck{K},\cv{V}) = \operatorname{softmax}\!\left(\frac{\cq{Q}\,\ck{K}^{\top}}{\sqrt{d_k}} + \text{mask}\right)\cv{V}`}</M>
      <p>
        <M>{String.raw`\cq{Q}\ck{K}^\top`}</M> is an <M>{String.raw`n \times n`}</M> table of scores, one for every
        pair of tokens. Row <M>i</M> holds how much token <M>i</M> wants to look at each token. The softmax runs along each
        row, so each token&apos;s weights sum to 1.
      </p>
      <p>
        The <M>{String.raw`\sqrt{d_k}`}</M> keeps the scores in a sane range. A dot product of two vectors with 128
        random components grows with the number of components. Without the division, scores get large, softmax puts all
        the weight on one key, and training stalls. That&apos;s the scale slider in the figure.
      </p>
      <p>
        The mask is what makes it a decoder. It adds <M>{String.raw`-\infty`}</M> to every score where the key comes
        after the query, and <M>{String.raw`e^{-\infty} = 0`}</M>, so a token can never look at the future. That&apos;s
        what lets the model learn to predict the next token without seeing it.
      </p>

      <h2>Step 4: many heads instead of one</h2>
      <p>
        One attention pattern per token is limiting. A token may need its subject, the previous word and a matching
        bracket all at once. So the model runs <M>h</M> attentions side by side. The 4,096 numbers of Q, K and V are cut
        into 32 slices of 128, and each slice (a <em>head</em>) does its own attention. The 32 results are glued back
        together and mixed by one more matrix, <M>{"W_O"}</M>:
      </p>
      <M block>{String.raw`\operatorname{MHA}(X) = \operatorname{Concat}(\text{head}_1, \dots, \text{head}_{32})\, W_O`}</M>
      <p>It costs about the same as one wide head, because the width is split, not multiplied.</p>

      <h2>Step 5: the feed-forward network</h2>
      <p>
        Attention moves information between tokens, but its output is mostly weighted averages, which is linear mixing.
        The feed-forward network (FFN) is where each token&apos;s vector gets transformed on its own:
      </p>
      <M block>{String.raw`\operatorname{FFN}(x) = \operatorname{GELU}(x W_1)\, W_2, \qquad W_1 \in \mathbb{R}^{d \times d_{ff}},\; W_2 \in \mathbb{R}^{d_{ff} \times d}`}</M>
      <p>
        The nonlinearity (GELU here) is the point. Without it the two matrices collapse into one:{" "}
        <M>{"(xW_1)W_2 = x(W_1W_2)"}</M>, and stacking layers would add nothing. Widening to 11,008 units gives the layer
        room: each unit acts like a detector that fires for some pattern, and <M>{"W_2"}</M> maps the detectors that
        fired back to the 4,096-wide stream. Llama uses SwiGLU, where one branch gates the other:{" "}
        <M>{String.raw`(\operatorname{SiLU}(xW_1) \odot xW_3)\,W_2`}</M>. The FFNs hold about two thirds of the
        model&apos;s parameters, and much of what it knows.
      </p>

      <h2>Step 6: residuals and normalization</h2>
      <p>
        Each sublayer adds its output to its input instead of replacing it: <M>{"x + f(x)"}</M>. That&apos;s the residual
        stream from step 1. A layer only has to learn a change to make, and information and gradients always have a
        direct path through all 32 layers.
      </p>
      <p>
        Before each sublayer, the vector is normalized to a steady size. LayerNorm subtracts the mean and divides by the
        standard deviation. Llama uses RMSNorm, which skips the mean:
      </p>
      <M block>{String.raw`\operatorname{RMSNorm}(x) = \frac{x}{\sqrt{\tfrac{1}{d}\sum_i x_i^2 + \epsilon}} \odot \gamma`}</M>
      <p>
        The original transformer normalized after the residual add. GPT-2 and later models normalize before each
        sublayer instead (pre-norm), which trains more stably when the stack is deep.
      </p>

      <h2>The whole block</h2>
      <p>Put together, one layer is:</p>
      <M block>{String.raw`H = X + \operatorname{MHA}(\operatorname{Norm}(X)), \qquad X' = H + \operatorname{FFN}(\operatorname{Norm}(H))`}</M>
      <p>Here it is step by step, with the shape of the data and the number of weights at each step:</p>

      <BlockFig />

      <h2>Encoder, decoder, or both</h2>
      <p>
        The block above is a decoder block because of the causal mask. Remove the mask and it&apos;s an encoder block.
        Those two blocks give three ways to build a model:
      </p>

      <ArchFig />

      <p>
        In an encoder-decoder model the decoder block has one extra step: <em>cross-attention</em>. Its queries come from
        the decoder, and its keys and values come from the encoder&apos;s output:
      </p>
      <M block>{String.raw`\operatorname{CrossAttn} = \operatorname{softmax}\!\left(\frac{\cq{Q}_{\text{dec}}\,\ck{K}_{\text{enc}}^{\top}}{\sqrt{d_k}}\right)\cv{V}_{\text{enc}}`}</M>
      <p>
        That&apos;s how each English word being written looks back at the French sentence. LLMs drop the encoder and
        cross-attention entirely. The prompt and the answer live in one sequence, and masked self-attention does both
        jobs: the answer tokens look back at the prompt the same way they look back at each other.
      </p>

      <h2>How an LLM uses the decoder</h2>
      <p>
        An LLM is the decoder block stacked <M>L</M> times, with the embedding table at the bottom and an output layer
        at the top. The output layer is one more matrix, <M>{String.raw`W_{\text{vocab}} \in \mathbb{R}^{d \times V}`}</M>,
        which gives every token position a score for each of the 32,000 vocabulary entries:
      </p>
      <M block>{String.raw`p(\text{next token}) = \operatorname{softmax}\big(\operatorname{Norm}(x_{\text{last}})\, W_{\text{vocab}}\big)`}</M>
      <p>
        Training uses plain text. For a sequence of <M>n</M> tokens, the model predicts token <M>{"t+1"}</M> at every
        position <M>t</M>, all in one forward pass. The causal mask keeps this honest, because position <M>t</M> never sees
        what comes after it. The loss is the average of <M>{String.raw`-\log p(\text{correct next token})`}</M> over the
        positions, so a single pass gives <M>n</M> training examples.
      </p>
      <p>
        Generation runs the same model in a loop: take the probabilities at the last position, pick a token (the most
        likely one, or a sample), append it, and run again. Rerunning the whole prompt for every new token would waste
        almost all the work, because the earlier tokens&apos; keys and values never change. Avoiding that waste is what
        part 2 is about.
      </p>

      <div className="next-card">
        <p className="text-[12px] uppercase tracking-[0.14em] text-premium-500 mb-2">Next · Part 2</p>
        <a href={`/blog/${next.slug}`} className="block group">
          <span className="font-serif text-2xl font-semibold text-premium-900 group-hover:text-accent transition-colors">{next.title} →</span>
          <span className="block mt-2 text-premium-600 leading-relaxed">{next.description}</span>
        </a>
      </div>
    </article>
  );
}
