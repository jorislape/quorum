// COMPUTE. Pure functions, no UI, no decisions. Missing data is null ("not scored"), never 0.

import { AGREEMENT_MAX_SPREAD } from "./theory";
import type { Condition, Criterion, Member, Option, QuorumState } from "./types";

export interface CellStat {
  optionId: string;
  criterionId: string;
  mean: number | null; // null = not scored by anyone
  spread: number | null; // null = fewer than 2 scores
  scorers: number;
  missing: string[]; // member names who have not scored this cell
}

export interface OptionTotal {
  optionId: string;
  name: string;
  total: number | null; // weighted, on the 1-5 scale; null if any cell is missing
  vsTeamMean: number | null;
  missingCells: number;
}

export interface CriterionDisagreement {
  criterionId: string;
  name: string;
  weight: number;
  spreadSum: number;
  share: number; // % of total disagreement, 0..100
  maxSpread: number;
  agreed: boolean;
}

export interface MemberPair {
  a: Member;
  b: Member;
  distance: number;
  scoresA: { option: string; score: number | null }[];
  scoresB: { option: string; score: number | null }[];
}

export interface EVRow {
  optionId: string;
  name: string;
  probability: number | null; // mean %, null if not entered
  payoff: number | null; // mean, null if not entered
  ev: number | null;
  missing: string[];
}

export interface Analysis {
  cells: CellStat[];
  totals: OptionTotal[];
  teamMean: number | null;
  ranked: OptionTotal[]; // only options with a total, best first
  disagreement: CriterionDisagreement[]; // ranked by share desc
  totalDisagreement: number;
  agreedCount: number;
  furthestApart: MemberPair | null; // on the top-disagreement criterion
  ev: EVRow[] | null; // null unless condition is RISK
  missingScores: { member: string; count: number }[];
}

export const score = (s: QuorumState, m: string, o: string, c: string): number | null => {
  const v = s.scores[m]?.[o]?.[c];
  return typeof v === "number" ? v : null;
};

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export function cellStats(s: QuorumState): CellStat[] {
  const out: CellStat[] = [];
  for (const o of s.options)
    for (const c of s.criteria) {
      const vals: number[] = [];
      const missing: string[] = [];
      for (const m of s.members) {
        const v = score(s, m.id, o.id, c.id);
        if (v === null) missing.push(m.name);
        else vals.push(v);
      }
      out.push({
        optionId: o.id,
        criterionId: c.id,
        mean: mean(vals),
        spread: vals.length >= 2 ? Math.max(...vals) - Math.min(...vals) : null,
        scorers: vals.length,
        missing,
      });
    }
  return out;
}

export function cellOf(cells: CellStat[], o: string, c: string) {
  return cells.find((x) => x.optionId === o && x.criterionId === c)!;
}

export function optionTotals(s: QuorumState, cells: CellStat[]): OptionTotal[] {
  const totals = s.options.map((o) => {
    let total = 0;
    let missingCells = 0;
    for (const c of s.criteria) {
      const cell = cellOf(cells, o.id, c.id);
      // Rule 4: a cell anyone has not scored makes the total "not scored" - never 0, never the average.
      if (cell.mean === null || cell.missing.length > 0) missingCells++;
      else total += (cell.mean * c.weight) / 100;
    }
    return { optionId: o.id, name: o.name, total: missingCells ? null : total, vsTeamMean: null as number | null, missingCells };
  });
  const scored = totals.filter((t) => t.total !== null).map((t) => t.total as number);
  const teamMean = scored.length ? scored.reduce((a, b) => a + b, 0) / scored.length : null;
  return totals.map((t) => ({ ...t, vsTeamMean: t.total !== null && teamMean !== null ? t.total - teamMean : null }));
}

export function disagreementByCriterion(s: QuorumState, cells: CellStat[]) {
  const rows = s.criteria.map((c) => {
    const spreads = s.options.map((o) => cellOf(cells, o.id, c.id).spread ?? 0);
    const spreadSum = spreads.reduce((a, b) => a + b, 0);
    const maxSpread = Math.max(0, ...spreads);
    return { criterionId: c.id, name: c.name, weight: c.weight, spreadSum, maxSpread, share: 0, agreed: maxSpread <= AGREEMENT_MAX_SPREAD };
  });
  const total = rows.reduce((a, r) => a + r.spreadSum, 0);
  for (const r of rows) r.share = total ? (r.spreadSum / total) * 100 : 0;
  rows.sort((a, b) => b.share - a.share || b.weight - a.weight);
  return { rows, total };
}

/** The two members whose scores on one criterion differ most (sum of absolute gaps across options). */
export function furthestApartOn(s: QuorumState, criterion: Criterion): MemberPair | null {
  let best: MemberPair | null = null;
  for (let i = 0; i < s.members.length; i++)
    for (let j = i + 1; j < s.members.length; j++) {
      const a = s.members[i];
      const b = s.members[j];
      let d = 0;
      for (const o of s.options) {
        const x = score(s, a.id, o.id, criterion.id);
        const y = score(s, b.id, o.id, criterion.id);
        if (x !== null && y !== null) d += Math.abs(x - y);
      }
      if (!best || d > best.distance) {
        best = {
          a,
          b,
          distance: d,
          scoresA: s.options.map((o) => ({ option: o.name, score: score(s, a.id, o.id, criterion.id) })),
          scoresB: s.options.map((o) => ({ option: o.name, score: score(s, b.id, o.id, criterion.id) })),
        };
      }
    }
  return best;
}

export function expectedValues(s: QuorumState): EVRow[] | null {
  if (s.condition !== "RISK") return null;
  return s.options.map((o: Option) => {
    const ps: number[] = [];
    const pays: number[] = [];
    const missing: string[] = [];
    for (const m of s.members) {
      const r = s.risk[m.id]?.[o.id];
      const okP = typeof r?.probability === "number";
      const okV = typeof r?.payoff === "number";
      if (okP) ps.push(r!.probability!);
      if (okV) pays.push(r!.payoff!);
      if (!okP || !okV) missing.push(m.name);
    }
    const p = missing.length ? null : mean(ps);
    const v = missing.length ? null : mean(pays);
    return { optionId: o.id, name: o.name, probability: p, payoff: v, ev: p !== null && v !== null ? (p / 100) * v : null, missing };
  });
}

export function missingScoresByMember(s: QuorumState) {
  const need = s.options.length * s.criteria.length;
  return s.members
    .map((m) => {
      let have = 0;
      for (const o of s.options) for (const c of s.criteria) if (score(s, m.id, o.id, c.id) !== null) have++;
      return { member: m.name, count: need - have };
    })
    .filter((x) => x.count > 0);
}

export function memberHasScoredAll(s: QuorumState, memberId: string, condition?: Condition) {
  for (const o of s.options) {
    for (const c of s.criteria) if (score(s, memberId, o.id, c.id) === null) return false;
    if (condition === "RISK") {
      const r = s.risk[memberId]?.[o.id];
      if (typeof r?.probability !== "number" || typeof r?.payoff !== "number") return false;
    }
  }
  return true;
}

export function analyse(s: QuorumState): Analysis {
  const cells = cellStats(s);
  const totals = optionTotals(s, cells);
  const scored = totals.filter((t) => t.total !== null);
  const teamMean = scored.length ? scored.reduce((a, t) => a + (t.total as number), 0) / scored.length : null;
  const ranked = [...scored].sort((a, b) => (b.total as number) - (a.total as number));
  const { rows, total } = disagreementByCriterion(s, cells);
  const topCrit = rows.length && total > 0 ? s.criteria.find((c) => c.id === rows[0].criterionId)! : null;
  return {
    cells,
    totals,
    teamMean,
    ranked,
    disagreement: rows,
    totalDisagreement: total,
    agreedCount: rows.filter((r) => r.agreed).length,
    furthestApart: topCrit ? furthestApartOn(s, topCrit) : null,
    ev: expectedValues(s),
    missingScores: missingScoresByMember(s),
  };
}

/** Relative margin of a over b, in %. */
export const relativeMargin = (a: number, b: number) => (b > 0 ? ((a - b) / b) * 100 : Infinity);
