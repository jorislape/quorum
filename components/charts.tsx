"use client";

// Inline SVG only. No chart library. Direct labels, no legend, tabular numbers.

import type { CriterionDisagreement, OptionTotal } from "@/lib/scoring";

const ACCENT = "#f6b73c";
const GREY = "#6b7484";
const INK = "#f4f6f9";
const MUTE = "#a7b0be";
const LINE = "#2b323e";

export function DivergingBars({ totals, teamMean }: { totals: OptionTotal[]; teamMean: number | null }) {
  const W = 360;
  const C = W / 2;
  const half = 118;
  const rowH = 52;
  const top = 30;
  const H = top + totals.length * rowH + 6;
  const maxAbs = Math.max(0.25, ...totals.map((t) => Math.abs(t.vsTeamMean ?? 0)));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="num w-full max-w-2xl" role="img" aria-label="Each option against the team mean">
      <text x={4} y={16} fill={MUTE} fontSize={12}>
        worse
      </text>
      <text x={W - 4} y={16} fill={MUTE} fontSize={12} textAnchor="end">
        better
      </text>
      <text x={C} y={16} fill={MUTE} fontSize={12} textAnchor="middle">
        team mean {teamMean !== null ? teamMean.toFixed(2) : "-"}
      </text>
      <line x1={C} x2={C} y1={top - 6} y2={H} stroke={MUTE} strokeWidth={1.5} />
      {totals.map((t, i) => {
        const y = top + i * rowH;
        const v = t.vsTeamMean;
        const len = v === null ? 0 : (Math.abs(v) / maxAbs) * half;
        const x = v !== null && v < 0 ? C - len : C;
        return (
          <g key={t.optionId}>
            <text x={v !== null && v < 0 ? C + 8 : C - 8} y={y + 14} fill={INK} fontSize={14} fontWeight={600} textAnchor={v !== null && v < 0 ? "start" : "end"}>
              {t.name}
            </text>
            {v === null ? (
              <text x={C + 8} y={y + 38} fill={MUTE} fontSize={13}>
                not scored
              </text>
            ) : (
              <>
                <rect x={x} y={y + 22} width={Math.max(len, 2)} height={20} rx={3} fill={v >= 0 ? ACCENT : GREY} />
                <text
                  x={v >= 0 ? C + len + 6 : C - len - 6}
                  y={y + 37}
                  fill={INK}
                  fontSize={14}
                  textAnchor={v >= 0 ? "start" : "end"}
                >
                  {(v >= 0 ? "+" : "") + v.toFixed(2)}
                </text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function DisagreementBars({ rows }: { rows: CriterionDisagreement[] }) {
  const W = 360;
  const rowH = 50;
  const H = rows.length * rowH + 4;
  const maxW = 270;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="num w-full max-w-2xl" role="img" aria-label="Share of disagreement by criterion">
      {rows.map((r, i) => {
        const y = i * rowH;
        const w = (r.share / 100) * maxW;
        return (
          <g key={r.criterionId}>
            <text x={0} y={y + 15} fill={INK} fontSize={14} fontWeight={600}>
              {r.name}
              <tspan fill={MUTE} fontWeight={400}>
                {"  "}weight {r.weight}%{r.agreed ? " - agree" : ""}
              </tspan>
            </text>
            <rect x={0} y={y + 22} width={maxW} height={18} rx={3} fill={LINE} />
            <rect x={0} y={y + 22} width={Math.max(w, r.share > 0 ? 2 : 0)} height={18} rx={3} fill={i === 0 && r.share > 0 ? ACCENT : GREY} />
            <text x={Math.min(w, maxW) + 6} y={y + 36} fill={INK} fontSize={14} fontWeight={i === 0 ? 700 : 400}>
              {Math.round(r.share)}%
            </text>
          </g>
        );
      })}
    </svg>
  );
}
