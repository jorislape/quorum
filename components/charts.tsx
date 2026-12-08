"use client";

// Charts: our own inline SVG marks inside plain HTML rows, so every label can wrap. No chart library.
// Company markers are the same everywhere: A = ink dot, B = accent dot (see Marker in ui.tsx).

import { motion } from "motion/react";
import type { PracticeStat } from "@/lib/scoring";
import { Marker } from "./ui";

const A_FILL = "var(--color-markA)";
const B_FILL = "var(--color-markB)";
const TRACK = "var(--color-line)";
const GREY = "#a39a8a";
const ease = { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const };
const f1 = (n: number | null) => (n === null ? "-" : n.toFixed(1));

/** One practice on its own 1-5 scale: a dot per company, joined by a line. Anchors wrap below. */
export function ScaleDumbbell({ stat, hot = false, big = false }: { stat: PracticeStat; hot?: boolean; big?: boolean }) {
  const a = stat.meanA;
  const b = stat.meanB;
  const W = 320;
  const pad = 12;
  const H = big ? 34 : 26;
  const y = H / 2;
  const X = (v: number) => pad + ((v - 1) / 4) * (W - 2 * pad);
  const r = big ? 9 : 7;
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label={`${stat.practice.name}: A ${f1(a)}, B ${f1(b)} on a 1 to 5 scale`}>
        <line x1={pad} x2={W - pad} y1={y} y2={y} stroke={TRACK} strokeWidth={2} />
        {[1, 2, 3, 4, 5].map((t) => (
          <line key={t} x1={X(t)} x2={X(t)} y1={y - 5} y2={y + 5} stroke={TRACK} strokeWidth={1.5} />
        ))}
        {a !== null && b !== null && (
          <>
            <motion.line y1={y} y2={y} stroke={hot ? B_FILL : GREY} strokeWidth={hot ? 4 : 3} initial={{ x1: X(3), x2: X(3) }} animate={{ x1: X(a), x2: X(b) }} transition={ease} />
            <motion.circle cy={y} r={r} fill={A_FILL} initial={{ cx: X(3) }} animate={{ cx: X(a) }} transition={ease} />
            <motion.circle cy={y} r={r} fill={B_FILL} stroke="var(--color-panel)" strokeWidth={2} initial={{ cx: X(3) }} animate={{ cx: X(b) }} transition={ease} />
          </>
        )}
      </svg>
      <div className="mt-1 flex justify-between gap-4 text-[13px] leading-snug text-mute">
        <span className="max-w-[48%]">1 = {stat.practice.low}</span>
        <span className="max-w-[48%] text-right">5 = {stat.practice.high}</span>
      </div>
    </div>
  );
}

/** Every practice, ranked: where each company sits. */
export function GapDumbbell({ rows, highlightId }: { rows: PracticeStat[]; highlightId?: string }) {
  return (
    <ol className="divide-y divide-line">
      {rows.map((r) => {
        const hot = r.practice.id === highlightId;
        return (
          <li key={r.practice.id} className="py-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className={`font-semibold ${hot ? "text-accent" : ""}`}>{r.practice.name}</p>
              <p className="stat text-sm text-mute">
                <Marker side="A" /> {f1(r.meanA)} <span className="mx-1 text-dim">/</span> <Marker side="B" /> {f1(r.meanB)}
              </p>
            </div>
            <div className="mt-1">
              <ScaleDumbbell stat={r} hot={hot} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Share of the weighted gap, ranked bars. */
export function ClashBars({ rows, highlightId }: { rows: PracticeStat[]; highlightId?: string }) {
  return (
    <ol className="space-y-3">
      {rows.map((r, i) => {
        const share = r.share ?? 0;
        const hot = r.practice.id === highlightId;
        return (
          <li key={r.practice.id}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-[15px] font-semibold">
                <span className="stat mr-2 text-dim">{String(i + 1).padStart(2, "0")}</span>
                {r.practice.name}
                {r.uncertainFlag && <span className="kicker ml-2 text-accent">assumed</span>}
              </p>
              <p className={`stat text-[15px] ${hot ? "font-bold text-accent" : "text-mute"}`}>{r.share === null ? "not scored" : `${Math.round(share)}%`}</p>
            </div>
            <svg viewBox="0 0 300 10" preserveAspectRatio="none" className="mt-1 block h-2.5 w-full" aria-hidden>
              <rect x={0} y={0} width={300} height={10} fill={TRACK} />
              <motion.rect x={0} y={0} height={10} fill={hot ? B_FILL : GREY} initial={{ width: 0 }} animate={{ width: (share / 100) * 300 }} transition={{ ...ease, delay: i * 0.04 }} />
            </svg>
            <p className="stat mt-1 text-xs text-dim">importance {f1(r.importance)} / 5</p>
          </li>
        );
      })}
    </ol>
  );
}
