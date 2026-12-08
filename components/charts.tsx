"use client";

// Inline SVG only. No chart library. Direct labels, no legend, tabular numbers.

import type { PracticeStat } from "@/lib/scoring";

const ACCENT = "#f6b73c";
const GREY = "#6b7484";
const INK = "#f4f6f9";
const MUTE = "#a7b0be";
const LINE = "#2b323e";

const f1 = (n: number | null) => (n === null ? "-" : n.toFixed(1));

export function ClashBars({ rows, ranked, highlightId }: { rows: PracticeStat[]; ranked: boolean; highlightId?: string }) {
  const W = 360;
  const rowH = 70;
  const maxW = 290;
  const H = rows.length * rowH + 4;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="num w-full max-w-2xl" role="img" aria-label="Share of culture clash by practice">
      {rows.map((r, i) => {
        const y = i * rowH;
        const share = r.share ?? 0;
        const w = (share / 100) * maxW;
        const hot = r.practice.id === highlightId;
        return (
          <g key={r.practice.id}>
            <text x={0} y={y + 15} fill={INK} fontSize={14} fontWeight={700}>
              {ranked ? `${i + 1}. ` : ""}
              {r.practice.name}
            </text>
            <text x={0} y={y + 33} fill={MUTE} fontSize={13}>
              A {f1(r.meanA)} {"->"} B {f1(r.meanB)}
              <tspan fill={GREY}>{"   "}importance {f1(r.importance)}</tspan>
              {r.uncertainFlag && (
                <tspan fill={ACCENT} fontWeight={700}>
                  {"   "}assumed
                </tspan>
              )}
            </text>
            <rect x={0} y={y + 42} width={maxW} height={18} rx={3} fill={LINE} />
            {r.share === null ? (
              <text x={6} y={y + 56} fill={MUTE} fontSize={12}>
                not scored
              </text>
            ) : (
              <>
                <rect x={0} y={y + 42} width={Math.max(w, share > 0 ? 2 : 0)} height={18} rx={3} fill={hot ? ACCENT : GREY} />
                <text x={Math.min(w, maxW) + 6} y={y + 56} fill={INK} fontSize={14} fontWeight={hot ? 800 : 400}>
                  {Math.round(share)}%
                </text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}
