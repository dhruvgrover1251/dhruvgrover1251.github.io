import katex from "katex";
import { CL } from "./kit";

// KaTeX math. `\cq{..}`, `\ck{..}`, `\cv{..}` color terms to match the figures.
// "#" starts a macro argument in TeX, so the hex colors are written with "##".
const hex = (c: string) => c.replace("#", "##");
const macros = {
  "\\cq": `\\textcolor{${hex(CL.q)}}{#1}`,
  "\\ck": `\\textcolor{${hex(CL.k)}}{#1}`,
  "\\cv": `\\textcolor{${hex(CL.v)}}{#1}`,
};

export function M({ children, block = false }: { children: string; block?: boolean }) {
  const html = katex.renderToString(children, { displayMode: block, throwOnError: false, macros: { ...macros } });
  return block ? (
    <div className="my-6 overflow-x-auto overflow-y-hidden" dangerouslySetInnerHTML={{ __html: html }} />
  ) : (
    <span dangerouslySetInnerHTML={{ __html: html }} />
  );
}
