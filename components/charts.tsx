"use client";

// Inline SVG only. No chart library. Direct labels, no legend, tabular numbers.
// Motion animates our own SVG elements (bar widths, dot positions); it does not draw charts.

import { motion } from "motion/react";
import type { PracticeStat } from "@/lib/scoring";
import { shortName } from "@/lib/scoring";

const ACCENT = "#f6b73c";
const GREY = "#6b7484";
const INK = "#f4f6f9";
const MUTE = "#a7b0be";
const LINE = "#2b323e";
const ease = { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const };

const f1 = (n: number | null) => (n === null ? "-" : n.toFixed(1));
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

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
        const w = Math.max((share / 100) * maxW, share > 0 ? 2 : 0);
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
                <motion.rect
                  x={0}
                  y={y + 42}
                  height={18}
                  rx={3}
                  fill={hot ? ACCENT : GREY}
                  initial={{ width: 0 }}
                  animate={{ width: w }}
                  transition={{ ...ease, delay: i * 0.04 }}
                />
                <motion.text
                  y={y + 56}
                  fill={INK}
                  fontSize={14}
                  fontWeight={hot ? 800 : 400}
                  initial={{ x: 6 }}
                  animate={{ x: Math.min(w, maxW) + 6 }}
                  transition={{ ...ease, delay: i * 0.04 }}
                >
                  {Math.round(share)}%
                </motion.text>
              </>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Where each company sits on every practice's own 1-5 scale.
 * One dot per company, joined by a line: the longer the line, the bigger the difference.
 */
export function GapDumbbell({ rows, highlightId }: { rows: PracticeStat[]; highlightId?: string }) {
  const W = 360;
  const x0 = 24;
  const x1 = 336;
  const rowH = 86;
  const H = rows.length * rowH + 6;
  const X = (v: number) => x0 + ((v - 1) / 4) * (x1 - x0);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="num w-full max-w-2xl" role="img" aria-label="Where each company sits on each practice, 1 to 5">
      {rows.map((r, i) => {
        const y = i * rowH;
        const hot = r.practice.id === highlightId;
        const a = r.meanA;
        const b = r.meanB;
        const ay = y + 48;
        const aLeft = a !== null && b !== null && a <= b;
        return (
          <g key={r.practice.id}>
            <text x={0} y={y + 14} fill={hot ? ACCENT : INK} fontSize={14} fontWeight={700}>
              {r.practice.name}
            </text>
            <line x1={x0} x2={x1} y1={ay} y2={ay} stroke={LINE} strokeWidth={2} />
            {[1, 2, 3, 4, 5].map((t) => (
              <line key={t} x1={X(t)} x2={X(t)} y1={ay - 4} y2={ay + 4} stroke={LINE} strokeWidth={1.5} />
            ))}
            {a !== null && b !== null ? (
              <>
                <motion.line
                  y1={ay}
                  y2={ay}
                  stroke={hot ? ACCENT : GREY}
                  strokeWidth={hot ? 4 : 3}
                  initial={{ x1: X(3), x2: X(3) }}
                  animate={{ x1: X(a), x2: X(b) }}
                  transition={ease}
                />
                <motion.circle cy={ay} r={7} fill={INK} initial={{ cx: X(3) }} animate={{ cx: X(a) }} transition={ease} />
                <motion.circle cy={ay} r={7} fill={ACCENT} stroke="#0b0d11" strokeWidth={2} initial={{ cx: X(3) }} animate={{ cx: X(b) }} transition={ease} />
                <motion.text
                  y={ay - 13}
                  fill={INK}
                  fontSize={12}
                  fontWeight={700}
                  textAnchor="middle"
                  initial={{ x: X(3) }}
                  animate={{ x: Math.min(Math.max(X(a), x0 + 12), x1 - 12) + (Math.abs(a - b) < 0.6 ? (aLeft ? -20 : 20) : 0) }}
                  transition={ease}
                >
                  A {a.toFixed(1)}
                </motion.text>
                <motion.text
                  y={ay - 13}
                  fill={ACCENT}
                  fontSize={12}
                  fontWeight={700}
                  textAnchor="middle"
                  initial={{ x: X(3) }}
                  animate={{ x: Math.min(Math.max(X(b), x0 + 12), x1 - 12) + (Math.abs(a - b) < 0.6 ? (aLeft ? 20 : -20) : 0) }}
                  transition={ease}
                >
                  B {b.toFixed(1)}
                </motion.text>
              </>
            ) : (
              <text x={x0} y={ay - 10} fill={MUTE} fontSize={12}>
                not scored
              </text>
            )}
            <text x={x0 - 6} y={y + 72} fill={MUTE} fontSize={11}>
              1 = {clip(r.practice.low, 24)}
            </text>
            <text x={x1 + 6} y={y + 72} fill={MUTE} fontSize={11} textAnchor="end">
              5 = {clip(r.practice.high, 24)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export { shortName };
