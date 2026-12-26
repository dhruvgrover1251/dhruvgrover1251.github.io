import { C, Figure } from "../components/kit";

// Scaled down 4:1 from Llama-3-8B (32 query heads, 8 KV heads) to 8 and 2.
function Row({ title, kv, note }: { title: string; kv: number; note: string }) {
  const per = 8 / kv;
  return (
    <div>
      <p className="text-[13px] font-semibold text-white mb-1">{title}</p>
      <p className="text-[12.5px] text-white/55 mb-3">{note}</p>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${kv}, minmax(0, 1fr))` }}>
        {Array.from({ length: kv }).map((_, g) => (
          <div key={g} className="rounded-lg border border-white/10 px-1 py-1.5">
            <div className="flex gap-1 justify-center mb-2">
              {Array.from({ length: per }).map((_, i) => (
                <span key={i} className="flex-1 max-w-7 h-6 rounded grid place-items-center text-[10px] font-mono" style={{ background: `${C.q}33`, color: C.q }}>
                  q{g * per + i + 1}
                </span>
              ))}
            </div>
            <div className="flex justify-center">
              <span className="w-full max-w-[4.5rem] h-6 rounded grid place-items-center text-[10px] font-mono" style={{ background: `${C.kv}33`, color: C.kv }}>
                KV{g + 1}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function GqaFig() {
  return (
    <Figure caption={<>Drawn with 8 query heads instead of 32. Top: every <span style={{ color: "#2f6fe0" }}>query head</span> has its own <span style={{ color: "#7c4dd6" }}>keys and values</span>, so all 8 sets go in the cache. Bottom: grouped-query attention, where each group of 4 query heads shares one set, so only 2 go in the cache. Llama-3-8B does the bottom version with 32 query heads and 8 KV sets.</>}>
      <div className="space-y-6">
        <Row title="Multi-head attention (Llama-2-7B)" kv={8} note="8 query heads, 8 K,V sets in the cache" />
        <Row title="Grouped-query attention (Llama-3-8B)" kv={2} note="8 query heads, 2 K,V sets in the cache: 4 times smaller" />
      </div>
    </Figure>
  );
}
