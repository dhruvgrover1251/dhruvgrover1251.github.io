import type { Metadata } from "next";
import "katex/dist/katex.min.css";
import { M } from "../components/math";
import Term from "../components/Term";
import { CL } from "../components/kit";
import LookupFig from "./LookupFig";
import RopeFig from "./RopeFig";
import BlockFig from "./BlockFig";
import ArchFig from "./ArchFig";
import HeadsFig from "./HeadsFig";
import { POSTS } from "../posts";
import { JsonLd, postJsonLd, postMetadata } from "../../lib/seo";

const post = POSTS.find((p) => p.slug === "transformer-basics")!;

export const metadata: Metadata = postMetadata(post);

const q = (s: string) => <span style={{ color: CL.q }}>{s}</span>;
const k = (s: string) => <span style={{ color: CL.k }}>{s}</span>;
const v = (s: string) => <span style={{ color: CL.v }}>{s}</span>;

const T = {
  softmax: (
    <>
      Turns a list of scores into positive weights that add up to 1. A bigger score gets exponentially more weight.
      <span className="block mt-2"><M>{String.raw`\operatorname{softmax}(z)_i = \frac{e^{z_i}}{\sum_j e^{z_j}}`}</M></span>
    </>
  ),
  gelu: (
    <>
      Gaussian Error Linear Unit. Passes large positive inputs almost unchanged and pushes negative ones toward 0, with a
      smooth bend in between. <M>{String.raw`\Phi`}</M> is the standard normal CDF.
      <span className="block mt-2"><M>{String.raw`\operatorname{GELU}(x) = x\,\Phi(x)`}</M></span>
      <span className="block mt-1"><M>{String.raw`\approx \tfrac{x}{2}\Big(1 + \tanh\!\big[\sqrt{2/\pi}\,(x + 0.044715\,x^3)\big]\Big)`}</M></span>
    </>
  ),
  swiglu: (
    <>
      Two projections of the same input. One goes through SiLU, and the result multiplies the other number by number
      (<M>{String.raw`\odot`}</M>), so it acts as a gate.
      <span className="block mt-2"><M>{String.raw`\operatorname{SiLU}(x) = x\,\sigma(x) = \frac{x}{1 + e^{-x}}`}</M></span>
      <span className="block mt-1"><M>{String.raw`\operatorname{SwiGLU}(x) = \operatorname{SiLU}(xW_1) \odot xW_3`}</M></span>
    </>
  ),
  layernorm: (
    <>
      Rescales the d numbers of one token to mean 0 and variance 1, then applies a learned scale γ and shift β.
      <span className="block mt-2"><M>{String.raw`\operatorname{LayerNorm}(x) = \frac{x - \mu}{\sqrt{\sigma^2 + \epsilon}} \odot \gamma + \beta`}</M></span>
    </>
  ),
  rmsnorm: (
    <>
      Like LayerNorm without subtracting the mean and without β: divide by the root mean square, then scale by γ.
      <span className="block mt-2"><M>{String.raw`\operatorname{RMSNorm}(x) = \frac{x}{\sqrt{\tfrac{1}{d}\sum_i x_i^2 + \epsilon}} \odot \gamma`}</M></span>
    </>
  ),
};

export default function Post() {
  return (
    <article className="post">
      <JsonLd data={postJsonLd(post, { about: ["Transformer (machine learning model)", "Attention mechanism", "Large language model", "Rotary position embedding"] })} />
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
          <li>A transformer turns text into a list of vectors, one per token, and refines them by passing them through a stack of identical blocks.</li>
          <li>Each block has two parts. Attention lets tokens pull information from each other, and a feed-forward network transforms each token on its own.</li>
          <li>Attention gives each token a query (what it looks for), a key (what it offers) and a value (what it hands over). The output is softmax(QKᵀ/√d_k + mask)·V.</li>
          <li>The original transformer had an encoder and a decoder. BERT keeps only the encoder. GPT and Llama keep only the decoder, whose mask stops a token from seeing later ones.</li>
        </ul>
      </aside>

      <h2>Where the transformer comes from</h2>
      <p>
        The transformer was introduced in 2017 in the paper &ldquo;Attention Is All You Need&rdquo;, for machine
        translation. The whole model fits in four steps:
      </p>
      <ol>
        <li>Split the text into tokens and turn each token into a vector.</li>
        <li>Add information about where each token sits in the sentence.</li>
        <li>
          Pass the vectors through a stack of identical blocks. Each block has an attention layer, where tokens look at
          each other, and a feed-forward network, which works on each token alone.
        </li>
        <li>Read the answer off the final vectors.</li>
      </ol>
      <p>
        The paper used two such stacks. An <em>encoder</em> read the source sentence, and a <em>decoder</em> wrote the
        translation one token at a time, looking at what it had written so far and at the encoder&apos;s output.
      </p>
      <p>
        Steps 1 to 6 below go through these pieces in order. They&apos;re the same in every transformer, so the
        sections stay general. Near the end we come back to the encoder and the decoder, how they differ, and which one
        today&apos;s language models use.
      </p>
      <p>
        To put real numbers on the shapes, I use the sizes of one open model, Llama-2-7B. Where it does something
        differently from the 2017 paper, I say so.
      </p>
      <div className="overflow-x-auto">
        <table>
          <thead><tr><th>Symbol</th><th>Meaning</th><th>Llama-2-7B</th></tr></thead>
          <tbody>
            <tr><td><M>n</M></td><td>tokens in the input</td><td>up to 4,096</td></tr>
            <tr><td><M>V</M></td><td>vocabulary size</td><td>32,000</td></tr>
            <tr><td><M>d</M></td><td>model width: numbers per token vector</td><td>4,096</td></tr>
            <tr><td><M>h</M></td><td>attention heads (step 4)</td><td>32</td></tr>
            <tr><td><M>{"d_k = d/h"}</M></td><td>numbers in each query, key and value</td><td>128</td></tr>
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
        The table is learned during training. Tokens used in similar ways end up with similar rows.
      </p>
      <p>
        Row <M>i</M> of <M>X</M> is token <M>i</M>&apos;s vector, and from here on it&apos;s the only thing the model
        keeps for that token. Every layer reads the vector, works out a change, and adds the change back onto it:
      </p>
      <M block>{String.raw`x_i \;\leftarrow\; x_i + \text{attention}(\dots), \qquad x_i \;\leftarrow\; x_i + \text{FFN}(x_i)`}</M>
      <p>
        So the vector that comes out of the last layer is the original embedding plus every change the layers made
        along the way. This running vector is called the token&apos;s <em>residual stream</em>. It&apos;s a
        &ldquo;stream&rdquo; because it flows through all the layers, and &ldquo;residual&rdquo; because the layers add
        to it rather than replace it (step 6 explains why). Each token has its own stream, so <M>X</M> is <M>n</M>{" "}
        streams side by side. At the end of the stack, these vectors are what the model reads its answer from.
      </p>

      <h2>Step 2: tell the model where each token is</h2>
      <p>
        Step 3 covers attention, the part where tokens look at each other. One fact about it matters already: attention
        compares every token with every other token, and it ignores their order. Shuffle the input and each token gets
        the same result, just in a different place. &ldquo;Dog bites man&rdquo; and &ldquo;man bites dog&rdquo; would
        look the same. So before attention runs, the model needs some way to know where each token sits.
      </p>
      <p>
        The original transformer does this in the simplest way: it adds a second vector to each token&apos;s embedding,
        one that depends only on the position. Position <M>p</M> gets a fixed vector <M>P_p</M> of 4,096 numbers, built
        from sine and cosine waves of different wavelengths:
      </p>
      <M block>{String.raw`P_{p,\,2i} = \sin\!\left(\frac{p}{10000^{2i/d}}\right), \qquad P_{p,\,2i+1} = \cos\!\left(\frac{p}{10000^{2i/d}}\right), \qquad X = E[\text{ids}] + P`}</M>
      <p>
        Each pair of numbers in <M>P_p</M> is a wave. The first pairs change quickly from one position to the next, so they
        tell neighbours apart. The last pairs change slowly, so they tell the start of a long text from the end. The
        same word now starts with a slightly different vector depending on where it sits, and the layers can use that
        difference. GPT-2 kept the same idea but learned the <M>P_p</M> vectors during training instead of fixing them.
      </p>
      <p>
        Newer models, Llama included, handle position inside attention instead of adding it to <M>X</M>. That method
        only makes sense once you know what attention does, so it comes right after step 3.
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
        Why multiply by a matrix? The token&apos;s vector <M>x</M> is a point in a 4,096-dimensional space, and
        everything the model knows about the token is mixed together in it. Multiplying by a matrix maps that point into
        a new space where each coordinate is a weighted sum of the old ones, so the matrix decides which directions in{" "}
        <M>x</M> count and which get thrown away. <M>W_Q</M>, <M>W_K</M> and <M>W_V</M> are three different maps of the
        same point, each into a smaller space of <M>d_k</M> numbers (128 in Llama-2-7B; step 4 explains
        where 128 comes from). Queries and keys land in the same space, so a dot product can
        compare them. In fact <M>{String.raw`\cq{q}\cdot\ck{k} = x_i\, W_Q W_K^{\top} x_j^{\top}`}</M>, so the two
        matrices together define what &ldquo;similar&rdquo; means for this layer, and training picks them.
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
        pair of tokens. Row <M>i</M> holds how much token <M>i</M> wants to look at each token. The <Term tip={T.softmax}>softmax</Term> runs along each
        row, so each token&apos;s weights sum to 1.
      </p>
      <p>
        The <M>{String.raw`\sqrt{d_k}`}</M> keeps the scores in a sane range. A dot product of two vectors with 128
        random components grows with the number of components. Without the division, scores get large, softmax puts all
        the weight on one key, and training stalls. That&apos;s the scale slider in the figure.
      </p>
      <p>
        The mask is optional. A decoder uses it to add <M>{String.raw`-\infty`}</M> to every score where the key comes
        after the query, and <M>{String.raw`e^{-\infty} = 0`}</M>, so a token can never look at the future. That&apos;s
        what lets a decoder learn to predict the next token without seeing it. An encoder leaves the mask out, so every
        token sees every other token.
      </p>

      <h2>Back to position: rotary embeddings</h2>
      <p>
        Llama doesn&apos;t add a position vector to <M>X</M>. It uses <em>rotary position embeddings</em> (RoPE), which
        act on the {q("query")} and {k("key")} instead. Right after a token&apos;s query and key are computed, RoPE
        rotates each of them by an angle proportional to the token&apos;s position. A query at position <M>m</M> turns by{" "}
        <M>{String.raw`m\theta`}</M> and a key at position <M>n</M> turns by <M>{String.raw`n\theta`}</M>.
      </p>
      <p>
        The score is a dot product, and a dot product only depends on the angle between the two vectors. So the two
        rotations partly cancel, and what&apos;s left depends only on the distance <M>m - n</M>. A token one place back
        always looks the same to a query, whether the pair sits at the start of the text or 3,000 tokens in.
      </p>
      <p>
        Why rotate <M>{"q"}</M> and <M>{"k"}</M> and not <M>x</M>? Because the cancelling only works on the vectors
        that go into the dot product. Write the rotation by angle <M>{String.raw`m\theta`}</M> as a matrix{" "}
        <M>{"R_m"}</M>. Rotate after the projection and the score is
      </p>
      <M block>{String.raw`(\cq{q}\,R_m) \cdot (\ck{k}\,R_n) = \cq{q}\, R_m R_n^{\top}\, \ck{k}^{\top} = \cq{q}\, R_{m-n}\, \ck{k}^{\top},`}</M>
      <p>
        which depends only on <M>m - n</M>. Rotate <M>x</M> first and <M>{"W_Q"}</M>, <M>{"W_K"}</M> sit between the
        two rotations: the score becomes <M>{String.raw`x_m R_m\, W_Q W_K^{\top}\, R_n^{\top} x_n^{\top}`}</M>, and the
        rotations no longer meet, so absolute positions leak back in. Rotating <M>x</M> would also change the value and
        everything downstream of it (the FFN, the residual stream). With RoPE, position only affects who looks at whom,
        not what gets handed over. That&apos;s why it&apos;s applied inside attention, in every layer.
      </p>

      <RopeFig />

      <p>
        A real model splits each 128-number query and key into 64 pairs and rotates each pair at its own speed. Fast pairs notice
        small distances and slow pairs notice large ones, the same trick as the sine waves above.
      </p>

      <h2>Step 4: many heads instead of one</h2>
      <p>
        Step 3 described one attention: each token gets one query, one key and one value of 128 numbers, and ends up
        with one set of weights over the other tokens. One pattern per token is limiting. A token may need its subject,
        the previous word and a matching bracket all at once.
      </p>
      <p>
        So the model runs <M>h</M> attentions side by side, each with its own <M>W_Q</M>, <M>W_K</M> and <M>W_V</M>.
        Each one is called a <em>head</em>. Llama-2-7B has 32 heads of 128 numbers, and{" "}
        <M>{String.raw`32 \times 128 = 4{,}096`}</M>, the width of the token vector. That&apos;s where 128 comes from:
        <M>{"d_k = d/h"}</M>.
      </p>
      <p>
        Each head&apos;s <M>{String.raw`W_Q^{(i)}`}</M> is <M>{String.raw`4{,}096 \times 128`}</M>: it takes the full
        4,096-number token vector and returns a 128-number query. Computing one query costs{" "}
        <M>{String.raw`4{,}096 \times 128`}</M> multiply-adds, and all 32 heads cost{" "}
        <M>{String.raw`32 \times 4{,}096 \times 128 = 4{,}096 \times 4{,}096`}</M>. Now put the 32 matrices next to
        each other, column block after column block. The result is one <M>{String.raw`4{,}096 \times 4{,}096`}</M>{" "}
        matrix, and multiplying by it gives the 32 queries one after another in a single 4,096-number row:
      </p>
      <M block>{String.raw`x\,\big[\,W_Q^{(1)} \;\big|\; W_Q^{(2)} \;\big|\; \cdots \;\big|\; W_Q^{(32)}\big] \;=\; \big[\,x W_Q^{(1)} \;\big|\; x W_Q^{(2)} \;\big|\; \cdots \;\big|\; x W_Q^{(32)}\big]`}</M>
      <p>
        Same numbers in, same numbers out, same count of multiply-adds. It&apos;s only a different way to store the
        weights. Real implementations use the one big matrix because a GPU runs one large multiply much faster than 32
        small ones: every multiply is a separate job the GPU has to launch, and a 128-column one is too small to keep
        all of the chip&apos;s cores busy. They then cut the 4,096-number result into 32 slices of 128, one per head. The same goes for K and V.
        Each head does its own attention on its slice, and the 32 results are glued back together and mixed by one more
        matrix, <M>{"W_O"}</M>. The whole thing is called <em>multi-head attention</em>, MHA for short:
      </p>
      <M block>{String.raw`\operatorname{MHA}(X) = \operatorname{Concat}(\text{head}_1, \dots, \text{head}_{32})\, W_O`}</M>
      <p>
        Gluing is just laying the outputs end to end. Each head returns 128 numbers per token, and 32 of them side by side
        make 4,096 again: numbers 1 to 128 come from head 1, numbers 129 to 256 from head 2, and so on. If the model
        stopped there, each head&apos;s result would stay locked in its own slice. <M>{"W_O"}</M> is a learned{" "}
        <M>{String.raw`4{,}096 \times 4{,}096`}</M> matrix, and each output number is a weighted sum of all 4,096 glued
        numbers, so it takes a share from every head. You can write the same thing head by head. Cut <M>{"W_O"}</M> into
        32 blocks of 128 rows, one per head:
      </p>
      <M block>{String.raw`\operatorname{Concat}(\text{head}_1, \dots, \text{head}_{32})\, W_O \;=\; \sum_{i=1}^{32} \text{head}_i\, W_O^{(i)}, \qquad W_O^{(i)} \in \mathbb{R}^{128 \times 4096}`}</M>
      <p>
        Each head writes into the full 4,096-number residual stream through its own slice of <M>{"W_O"}</M>, and the
        writes add up. Here it is with 2 heads and 4 numbers instead of 32 and 4,096:
      </p>

      <HeadsFig />

      <p>
        Splitting is also why 32 heads cost no more than one. Take one token going through <M>{"W_Q"}</M>. Every number
        that comes out is a weighted sum of the 4,096 numbers going in, so it costs 4,096 multiply-adds:
      </p>
      <div className="overflow-x-auto">
        <table>
          <thead><tr><th>Setup</th><th>Numbers out per head</th><th>Work per head</th><th>Total for all heads</th></tr></thead>
          <tbody>
            <tr><td>1 head</td><td>4,096</td><td>4,096 × 4,096 = 16.8M</td><td>16.8M</td></tr>
            <tr><td>32 heads, split (real models)</td><td>128</td><td>4,096 × 128 = 0.52M</td><td>32 × 0.52M = 16.8M</td></tr>
            <tr><td>32 heads, not split</td><td>4,096</td><td>16.8M</td><td>32 × 16.8M = 537M</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        The first two rows do the same amount of work. The same holds for <M>{"W_K"}</M>, <M>{"W_V"}</M>,{" "}
        <M>{"W_O"}</M> and the scores, because each head compares 128-number queries and keys instead of 4,096-number
        ones. So splitting gets 32 attention patterns for the price of one. If every head kept all 4,096 numbers,
        everything would cost 32 times more.
      </p>

      <h2>Step 5: the feed-forward network</h2>
      <p>
        Attention moves information between tokens, but its output is mostly weighted averages, which is linear mixing.
        The feed-forward network (FFN) is where each token&apos;s vector gets transformed on its own:
      </p>
      <M block>{String.raw`\operatorname{FFN}(x) = \operatorname{GELU}(x W_1)\, W_2, \qquad W_1 \in \mathbb{R}^{d \times d_{ff}},\; W_2 \in \mathbb{R}^{d_{ff} \times d}`}</M>
      <p>
        The nonlinearity (<Term tip={T.gelu}>GELU</Term> here) is the point. Without it the two matrices collapse into
        one: <M>{"(xW_1)W_2 = x(W_1W_2)"}</M>, and stacking layers would add nothing.
      </p>
      <p>
        The middle of the FFN is wider than the stream: <M>{"d_{ff}"}</M> numbers instead of 4,096. Each of those
        numbers acts like a detector that fires for some pattern in the token&apos;s vector, and <M>{"W_2"}</M> maps the
        detectors that fired back to the 4,096-wide stream. More detectors means more patterns the layer can recognise.
        The original transformer used <M>{String.raw`d_{ff} = 4d`}</M>. Llama uses{" "}
        <Term tip={T.swiglu}>SwiGLU</Term>, where one branch gates the other:
      </p>
      <M block>{String.raw`\operatorname{FFN}(x) = \big(\operatorname{SiLU}(xW_1) \odot xW_3\big)\,W_2`}</M>
      <p>
        That&apos;s three matrices instead of two. To keep the parameter count about the same, Llama shrinks the
        width to two thirds of <M>4d</M>: <M>{String.raw`\tfrac{2}{3} \cdot 4 \cdot 4{,}096 \approx 10{,}923`}</M>,
        rounded up to a multiple of 256, which is 11,008. The FFNs hold about two thirds of the model&apos;s parameters,
        and much of what it knows.
      </p>

      <h2>Step 6: residuals and normalization</h2>
      <p>
        Each sublayer adds its output to its input instead of replacing it: <M>{"x + f(x)"}</M>. That&apos;s the update rule
        from step 1. A layer only has to learn a change to make, and information and gradients always have a
        direct path through all 32 layers.
      </p>
      <p>
        Before each sublayer, the vector is normalized to a steady size. <Term tip={T.layernorm}>LayerNorm</Term> subtracts the mean and divides by the
        standard deviation. Llama uses <Term tip={T.rmsnorm}>RMSNorm</Term>, which skips the mean:
      </p>
      <M block>{String.raw`\operatorname{RMSNorm}(x) = \frac{x}{\sqrt{\tfrac{1}{d}\sum_i x_i^2 + \epsilon}} \odot \gamma`}</M>
      <p>
        The original transformer normalized after the residual add. GPT-2 and later models normalize before each
        sublayer instead (pre-norm), which trains more stably when the stack is deep.
      </p>

      <h2>The whole block</h2>
      <p>Put together, one layer is:</p>
      <M block>{String.raw`H = X + \operatorname{MHA}(\operatorname{Norm}(X)), \qquad X' = H + \operatorname{FFN}(\operatorname{Norm}(H))`}</M>
      <p>
        Read it left to right. Normalize each token&apos;s vector (<M>{String.raw`\operatorname{Norm}`}</M>, step 6), run
        multi-head attention on it (<M>{String.raw`\operatorname{MHA}`}</M>, steps 3 and 4), and add the result back
        onto <M>X</M>. That gives <M>H</M>. Then normalize <M>H</M>, run the feed-forward
        network (<M>{String.raw`\operatorname{FFN}`}</M>, step 5), and add that back too. <M>{"X'"}</M> is the input to the next
        layer.
      </p>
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
        Generating text is the same model run in a loop, one new token per run. Say the prompt is &ldquo;The cat
        sat&rdquo;:
      </p>
      <ol>
        <li>
          Run the model on the 3 tokens. The last position, &ldquo;sat&rdquo;, gives a probability for every word in
          the vocabulary.
        </li>
        <li>
          Pick one. Either take the most likely word, or draw one at random with those probabilities (that&apos;s
          what &ldquo;sampling&rdquo; means, and it&apos;s why the same prompt can give different answers). Say it
          picks &ldquo;on&rdquo;.
        </li>
        <li>Append it. The input is now &ldquo;The cat sat on&rdquo;. Run the model again to get the next word, and so on.</li>
      </ol>
      <p>
        Done naively, run 2 recomputes &ldquo;The cat sat&rdquo; from scratch, even though nothing about those three
        tokens has changed. Because of the causal mask, a token only ever looks at tokens before it, so adding
        &ldquo;on&rdquo; at the end can&apos;t change the earlier tokens&apos; vectors, in any layer. Their {k("keys")}{" "}
        and {v("values")} come out exactly the same as last time.
      </p>
      <p>
        So real inference engines keep every token&apos;s keys and values in memory (the <em>KV cache</em>) and only
        process the new token. &ldquo;on&rdquo; gets its own {q("query")}, key and value in each layer, its query is
        compared with the stored keys of &ldquo;The cat sat&rdquo; plus its own, and its key and value are added to
        the cache for the next run. The old queries aren&apos;t kept: a token&apos;s query is only used to compute that
        token&apos;s own attention output, and for the old tokens that&apos;s already done.
      </p>

    </article>
  );
}
