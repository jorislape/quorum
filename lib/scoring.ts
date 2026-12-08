// COMPUTE. Pure functions, no UI, no decisions. Missing data is null ("not scored"), never 0.

import { T } from "./theory";
import type { Evidence, Person, Practice, QuorumState } from "./types";

export interface PracticeStat {
  practice: Practice;
  meanA: number | null;
  meanB: number | null;
  gap: number | null;
  importance: number | null; // mean across everyone who rated it
  weightedClash: number | null;
  share: number | null; // % of the total weighted clash
  evidence: Record<Evidence, number>;
  evidenceRaters: number;
  uncertainPct: number; // % of raters tagging UNCERTAINTY
  observedTag: "CERTAINTY" | "RISK" | null; // CERTAINTY or RISK held by >= the majority threshold
  uncertainFlag: boolean;
  missing: string[]; // names of people who have not fully rated this practice
}

export interface FurthestPair {
  a: Person;
  b: Person;
  scoreA: number;
  scoreB: number;
}

export type PickStatus = "first" | "topTwo" | "outside";
export interface LeaderResult {
  leader: Person;
  picks: { practice: Practice; status: PickStatus }[];
  confidence: number | null;
  namedTop: boolean; // picked a practice ranked first (ties count)
  inTopTwo: number; // how many of the picks are in the actual top two (ties count)
}

export interface Analysis {
  stats: PracticeStat[]; // in entered order
  ranked: PracticeStat[]; // scored practices, highest share first
  totalClash: number;
  top: PracticeStat | null;
  firstIds: string[]; // every practice tied for first
  topTwoIds: string[]; // every practice ranked first or second, ties included
  furthest: FurthestPair | null; // on the top practice
  leaders: LeaderResult[];
  meanConfidence: number | null;
  mostPicked: Practice[]; // the practice(s) leaders picked most
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

export const leaders = (s: QuorumState) => s.people.filter((p) => p.role === "LEADER");

export function personComplete(s: QuorumState, personId: string) {
  return s.practices.every((pr) => {
    const r = s.ratings[personId]?.[pr.id];
    return typeof r?.how === "number" && typeof r?.matters === "number" && !!r?.evidence;
  });
}

export function practiceStats(s: QuorumState): PracticeStat[] {
  const stats = s.practices.map((pr) => {
    const a: number[] = [];
    const b: number[] = [];
    const imp: number[] = [];
    const evidence: Record<Evidence, number> = { CERTAINTY: 0, RISK: 0, UNCERTAINTY: 0 };
    const missing: string[] = [];
    for (const p of s.people) {
      const r = s.ratings[p.id]?.[pr.id];
      if (typeof r?.how === "number") (p.side === "A" ? a : b).push(r.how);
      if (typeof r?.matters === "number") imp.push(r.matters);
      if (r?.evidence) evidence[r.evidence]++;
      if (typeof r?.how !== "number" || typeof r?.matters !== "number" || !r?.evidence) missing.push(p.name);
    }
    const meanA = mean(a);
    const meanB = mean(b);
    // Rule 4: one missing rating makes the practice "not scored" - never 0, never the average.
    const complete = missing.length === 0 && meanA !== null && meanB !== null;
    const gap = complete ? Math.abs((meanA as number) - (meanB as number)) : null;
    const importance = complete ? mean(imp) : null;
    const raters = evidence.CERTAINTY + evidence.RISK + evidence.UNCERTAINTY;
    const pctOf = (n: number) => (raters ? (n / raters) * 100 : 0);
    const uncertainPct = pctOf(evidence.UNCERTAINTY);
    const observedTag =
      pctOf(evidence.RISK) >= T.UNCERTAIN_MAJORITY && evidence.RISK >= evidence.CERTAINTY
        ? "RISK"
        : pctOf(evidence.CERTAINTY) >= T.UNCERTAIN_MAJORITY
        ? "CERTAINTY"
        : null;
    return {
      practice: pr,
      meanA,
      meanB,
      gap,
      importance,
      weightedClash: gap !== null && importance !== null ? gap * importance : null,
      share: null as number | null,
      evidence,
      evidenceRaters: raters,
      uncertainPct,
      observedTag: observedTag as PracticeStat["observedTag"],
      uncertainFlag: raters > 0 && uncertainPct >= T.UNCERTAIN_MAJORITY,
      missing,
    };
  });
  const total = stats.reduce((acc, x) => acc + (x.weightedClash ?? 0), 0);
  for (const x of stats) if (x.weightedClash !== null) x.share = total > 0 ? (x.weightedClash / total) * 100 : 0;
  return stats;
}

/** The two people (from different companies) whose 'how it works here' scores differ most on one practice. */
export function furthestApart(s: QuorumState, practiceId: string): FurthestPair | null {
  let best: FurthestPair | null = null;
  for (const a of s.people.filter((p) => p.side === "A"))
    for (const b of s.people.filter((p) => p.side === "B")) {
      const x = s.ratings[a.id]?.[practiceId]?.how;
      const y = s.ratings[b.id]?.[practiceId]?.how;
      if (typeof x !== "number" || typeof y !== "number") continue;
      if (!best || Math.abs(x - y) > Math.abs(best.scoreA - best.scoreB)) best = { a, b, scoreA: x, scoreB: y };
    }
  return best;
}

export function analyse(s: QuorumState): Analysis {
  const stats = practiceStats(s);
  const ranked = stats.filter((x) => x.share !== null).sort((x, y) => (y.share as number) - (x.share as number));
  const totalClash = stats.reduce((acc, x) => acc + (x.weightedClash ?? 0), 0);
  const top = ranked.length && totalClash > 0 ? ranked[0] : null;
  const EPS = 1e-9;
  const sh = (x: PracticeStat) => x.share as number;
  const firstIds = top ? ranked.filter((x) => Math.abs(sh(x) - sh(top)) < EPS).map((x) => x.practice.id) : [];
  // Second place is the best share below first; everything tied with it is also "top two".
  const second = ranked.find((x) => !firstIds.includes(x.practice.id) && sh(x) > EPS);
  const topTwo =
    firstIds.length >= 2 || !second
      ? firstIds
      : [...firstIds, ...ranked.filter((x) => Math.abs(sh(x) - sh(second)) < EPS).map((x) => x.practice.id)];

  const ls = leaders(s).map((l) => {
    const pred = s.predictions[l.id];
    const picked = (pred?.lockedAt ? pred.practiceIds : [])
      .map((id) => s.practices.find((p) => p.id === id))
      .filter(Boolean) as Practice[];
    const picks = picked.map((practice) => ({
      practice,
      status: (firstIds.includes(practice.id) ? "first" : topTwo.includes(practice.id) ? "topTwo" : "outside") as PickStatus,
    }));
    return {
      leader: l,
      picks,
      confidence: pred?.lockedAt && typeof pred.confidence === "number" ? pred.confidence : null,
      namedTop: picks.some((p) => p.status === "first"),
      inTopTwo: picks.filter((p) => p.status !== "outside").length,
    };
  });
  const counts = new Map<string, number>();
  for (const l of ls) for (const p of l.picks) counts.set(p.practice.id, (counts.get(p.practice.id) ?? 0) + 1);
  const maxCount = Math.max(0, ...counts.values());
  const mostPicked = s.practices.filter((p) => maxCount > 0 && counts.get(p.id) === maxCount);

  return {
    stats,
    ranked,
    totalClash,
    top,
    firstIds,
    topTwoIds: topTwo,
    furthest: top ? furthestApart(s, top.practice.id) : null,
    leaders: ls,
    meanConfidence: mean(ls.map((l) => l.confidence).filter((c): c is number => c !== null)),
    mostPicked,
  };
}

export const shortName = (p: Practice) => p.short ?? p.name.charAt(0).toLowerCase() + p.name.slice(1);

export const fmt1 = (n: number | null) => (n === null ? "not scored" : n.toFixed(1));
