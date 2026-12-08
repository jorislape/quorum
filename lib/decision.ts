// CHOOSE. Reads the analysis from scoring.ts and applies the rules. First match wins. No UI imports.
// Order: R0 -> R3 -> R4 -> R1 -> R2 (see ENGINE_ORDER_NOTE in theory.ts).
// Everything the screens, the record and the chat copy say about the result is built here, once.

import { analyse, fmt1, leaders, personComplete, shortName, type Analysis, type PracticeStat } from "./scoring";
import {
  EVIDENCE,
  EXPERIMENT_DAYS,
  EXPERIMENT_TITLE,
  NO_GAP,
  GENERIC_PILOT_TITLE,
  PILOT_TITLES,
  SPREAD_PILOT_TITLE,
  GENERIC_PILOT,
  GENERIC_TEST,
  PILOT_REVIEW_DAYS,
  RULES,
  SPREAD_PILOT,
  T,
  THEORY,
} from "./theory";
import type { QuorumState, Side } from "./types";
import { companyName, setupIssues, word } from "./validation";

export type RuleCode = keyof typeof RULES;

export interface MissingItem {
  what: string;
  whose: string;
}
export interface RuleCheck {
  code: RuleCode;
  matched: boolean;
  because: string;
}
export interface Experiment {
  hypothesis: string;
  test: string;
  success: string;
  by: string;
}
export interface SideScore {
  side: Side;
  company: string;
  mean: number;
  lean: string;
}
export interface ClashSummary {
  headline: string;
  shareLine: string;
  shareShort: string;
  evidencePhrase: string;
  evidenceShort: string;
  sides: SideScore[] | null; // null when no single practice is named (R2)
  scale: { low: string; high: string } | null;
}

export interface Finding {
  rule: RuleCode;
  title: string;
  headline: string;
  reason: string;
  details: string[];
  missing: MissingItem[];
  experiment?: Experiment;
  clash: ClashSummary | null; // null for R0 and R3: no ranking is shown
  theory?: keyof typeof THEORY;
  verdict: { withheld: boolean; text: string };
  next: { title: string; action: string; review: string };
  kicker: string; // "Leaders flagged deadlines · Biggest gap: decision approvals"
  doNotIntegrate: string;
  trace: RuleCheck[];
  analysis: Analysis;
}

const pct = (n: number) => `${Math.round(n)}%`;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function dayFromNow(days: number, now = new Date()) {
  const d = new Date(now.getTime() + days * 24 * 3600 * 1000);
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(d);
}

export function names(s: QuorumState) {
  return { A: companyName(s, "A"), B: companyName(s, "B") };
}

/** "1 cited evidence, 4 estimated from experience, and 1 was unsure" */
export function evidencePhrase(x: PracticeStat) {
  const u = x.evidence.UNCERTAINTY;
  return `${x.evidence.CERTAINTY} ${EVIDENCE.CERTAINTY.did}, ${x.evidence.RISK} ${EVIDENCE.RISK.did}, and ${u} ${u === 1 ? "was unsure" : EVIDENCE.UNCERTAINTY.did}`;
}

function lean(mean: number, low: string, high: string) {
  if (mean < 3) return `closer to "${low}"`;
  if (mean > 3) return `closer to "${high}"`;
  return "in the middle of the scale";
}

const listAnd = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);

/** Everything that blocks a finding, with whose it is. Empty list = ready. */
export function missingInputs(s: QuorumState): MissingItem[] {
  const out: MissingItem[] = setupIssues(s).map((what) => ({ what, whose: "Facilitator" }));
  for (const l of leaders(s)) if (!s.predictions[l.id]?.lockedAt) out.push({ what: "Prediction not filed", whose: l.name });
  for (const p of s.people) {
    if (personComplete(s, p.id) && s.submitted.includes(p.id)) continue;
    const left = s.practices.filter((pr) => {
      const r = s.ratings[p.id]?.[pr.id];
      return !(typeof r?.how === "number" && typeof r?.matters === "number" && r?.evidence);
    }).length;
    out.push({ what: left ? `${left} of ${s.practices.length} practices not scored` : "Scores not submitted", whose: p.name || "Unnamed participant" });
  }
  return out;
}

/** The prediction verdict. Built from the actual ranking, ties included. Shared by screen, record and chat. */
export function predictionVerdict(a: Analysis, s: QuorumState): string {
  const L = a.leaders;
  const n = L.length;
  if (!n) return "No leader predictions to compare.";
  if (!a.top) return "The two companies scored every practice the same, so there is no clash to check the predictions against.";
  const short = (id: string) => shortName(s.practices.find((p) => p.id === id)!);
  const firstText = listAnd(a.firstIds.map(short));
  const rankVerb = a.firstIds.length > 1 ? "would tie for first" : "would rank first";

  // Sentence 1: the actual top two
  const common = a.topTwoIds.filter((id) => L.every((l) => l.picks.some((p) => p.practice.id === id)));
  let s1: string;
  if (common.length) {
    s1 =
      n === 1
        ? `${L[0].leader.name} picked ${listAnd(common.map(short))}, which ${common.length > 1 ? "are" : "is"} in the actual top two.`
        : `${n === 2 ? "Both leaders" : `All ${word(n)} leaders`} included ${listAnd(common.map(short))} in their top two.`;
  } else if (L.some((l) => l.inTopTwo > 0)) {
    s1 = L.map((l) => `${l.leader.name} had ${word(l.inTopTwo)} of two picks in the actual top two`).join("; ") + ".";
  } else {
    s1 = n === 1 ? `${L[0].leader.name} picked nothing from the actual top two.` : n === 2 ? "Neither leader picked a practice from the actual top two." : "None of the leaders picked a practice from the actual top two.";
  }

  // Sentence 2: the practice ranked first
  const hit = L.filter((l) => l.namedTop);
  let s2: string;
  if (hit.length === 0) s2 = `${n === 1 ? `${L[0].leader.name} did not predict` : n === 2 ? "Neither predicted" : "None of them predicted"} that ${firstText} ${rankVerb}.`;
  else if (hit.length === n) s2 = `${n === 1 ? `${L[0].leader.name} predicted` : n === 2 ? "Both predicted" : "All of them predicted"} that ${firstText} ${rankVerb}.`;
  else
    s2 = `${listAnd(hit.map((l) => l.leader.name))} predicted that ${firstText} ${rankVerb}; ${listAnd(L.filter((l) => !l.namedTop).map((l) => l.leader.name))} did not.`;

  // Sentence 3: stated confidence
  const confs = L.map((l) => l.confidence).filter((c): c is number => c !== null);
  const same = confs.length && confs.every((c) => c === confs[0]);
  const s3 = !confs.length
    ? ""
    : same
    ? `${n === 1 ? `${L[0].leader.name}'s` : "Their"} stated confidence was ${confs[0]} out of 5.`
    : `Their average stated confidence was ${(a.meanConfidence as number).toFixed(1)} out of 5.`;
  return [s1, s2, s3].filter(Boolean).join(" ");
}

export function decide(s: QuorumState, now = new Date()): Finding {
  const f = decideCore(s, now);
  const flagged = listAnd(f.analysis.mostPicked.map(shortName));
  const leadersPart = flagged ? `Leaders flagged ${flagged}` : "No leader predictions";
  const first = f.analysis.firstIds.map((id) => shortName(s.practices.find((p) => p.id === id)!));
  const gapPart =
    f.rule === "R0"
      ? "Biggest gap: not measured yet"
      : f.rule === "R3"
      ? "Biggest gap: not ranked - mostly assumed"
      : !f.analysis.top
      ? NO_GAP.kicker
      : f.rule === "R2" || !first.length
      ? "No single biggest gap"
      : `Biggest gap: ${listAnd(first)}`;
  return { ...f, kicker: `${leadersPart} · ${gapPart}` };
}

const pilotTitle = (p: { id: string; short?: string; name: string }) => PILOT_TITLES[p.id] ?? GENERIC_PILOT_TITLE(shortName(p as never));

function decideCore(s: QuorumState, now: Date): Omit<Finding, "kicker"> {
  const a = analyse(s);
  const n = names(s);
  const trace: RuleCheck[] = [];
  const base = { analysis: a, trace, missing: [] as MissingItem[], details: [] as string[] };

  // R0 NOT READY
  const missing = missingInputs(s);
  trace.push({ code: "R0", matched: missing.length > 0, because: missing.length ? `${missing.length} input(s) missing` : "All inputs present" });
  if (missing.length)
    return {
      ...base,
      rule: "R0",
      title: RULES.R0.title,
      headline: "Not enough evidence to say where these cultures clash.",
      reason: "Quorum shows no clash map, no ranking and no finding until every input is in.",
      missing,
      clash: null,
      verdict: { withheld: true, text: "Predictions stay sealed until every input is in." },
      next: { title: "Fill the missing inputs", action: "Fill every missing item listed above, then reveal again.", review: `Re-run this by ${dayFromNow(EXPERIMENT_DAYS, now)}.` },
      doNotIntegrate: "Do not merge any team, standardise any process or announce an integration plan until every missing item above is filled.",
    };

  const top = a.top;
  const people = s.people.length;
  const practices = s.practices.length;
  const evLine = top ? `Ratings for ${shortName(top.practice)}: ${evidencePhrase(top)}.` : "No ratings to assess.";

  // R3 TOO UNCERTAIN TO RANK - checked before anything is ranked
  const r3 = !!top && top.uncertainFlag;
  trace.push({
    code: "R3",
    matched: r3,
    because: top ? `${pct(top.uncertainPct)} of raters marked the largest gap as an assumption (refuse at ${T.UNCERTAIN_MAJORITY}%+)` : "No gap between the companies",
  });
  if (r3 && top) {
    const high: Side = (top.meanB ?? 0) >= (top.meanA ?? 0) ? "B" : "A";
    const low: Side = high === "B" ? "A" : "B";
    const mean = (x: Side) => (x === "A" ? top.meanA : top.meanB);
    const by = dayFromNow(EXPERIMENT_DAYS, now);
    const test = cap(`${top.practice.test ?? GENERIC_TEST}.`);
    return {
      ...base,
      rule: "R3",
      title: RULES.R3.title,
      headline: "You are assuming, not observing.",
      reason: `${cap(word(top.evidence.UNCERTAINTY))} of ${word(top.evidenceRaters)} participants said they were unsure how one practice works. Quorum will not rank practices or name a clash until you have observed it.`,
      experiment: {
        hypothesis: `${cap(shortName(top.practice))} at ${n[high]} are closer to "${top.practice.high}" (guessed ${fmt1(mean(high))}) than at ${n[low]} (guessed ${fmt1(mean(low))}).`,
        test,
        success: "If the observed gap between the two offices is 2 points or more on the 1-5 scale, the clash is real. If it is under 1 point, it was an assumption.",
        by: `You will know by ${by}.`,
      },
      clash: null,
      theory: "experiments",
      verdict: {
        withheld: true,
        text: "Accuracy verdict withheld. Most participants were unsure about the largest gap, so Quorum cannot yet say which predictions were right.",
      },
      next: { title: EXPERIMENT_TITLE, action: test, review: `Review the observations on ${by}, then re-run Quorum.` },
      doNotIntegrate: `Do not standardise, merge or announce a common rule for ${shortName(top.practice)} until the experiment has a result.`,
    };
  }

  const verdict = { withheld: false, text: predictionVerdict(a, s) };
  const dominant = !!top && (top.share as number) >= T.CONCENTRATION && (top.importance as number) >= T.MATERIAL_IMPORTANCE;
  const domBecause = top
    ? `'${top.practice.name}' holds ${pct(top.share as number)} of the weighted gap (needs ${T.CONCENTRATION}%+) and importance ${fmt1(top.importance)} (needs ${T.MATERIAL_IMPORTANCE}+)`
    : "No gap";
  const pair = a.furthest
    ? `Furthest apart: ${a.furthest.a.name} (${n.A}) scored ${a.furthest.scoreA}, ${a.furthest.b.name} (${n.B}) scored ${a.furthest.scoreB}.`
    : "";

  const clashFor = (x: PracticeStat, headline: string, withSides: boolean): ClashSummary => {
    const sh = shortName(x.practice);
    const verb = /s$/.test(sh) ? "account" : "accounts";
    return {
      headline,
      shareLine: `${cap(sh)} ${verb} for ${pct(x.share as number)} of the weighted gap across ${word(practices)} practices, based on ${word(people)} participants.`,
      shareShort: `${pct(x.share as number)} of the weighted gap (${practices} practices, ${people} participants).`,
      evidencePhrase: `Ratings for ${sh}: ${evidencePhrase(x)}.`,
      evidenceShort: `${evidencePhrase(x).replace(", and ", ", ")}.`,
      sides: withSides
        ? (["A", "B"] as Side[]).map((side) => {
            const m = (side === "A" ? x.meanA : x.meanB) as number;
            return { side, company: n[side], mean: m, lean: lean(m, x.practice.low, x.practice.high) };
          })
        : null,
      scale: { low: x.practice.low, high: x.practice.high },
    };
  };

  const firstShorts = a.firstIds.map((id) => shortName(s.practices.find((p) => p.id === id)!));
  const biggest = (sh: string) =>
    firstShorts.length > 1 ? `The biggest reported differences are ${listAnd(firstShorts)}, tied.` : `The biggest reported difference is ${sh}.`;
  const tieNote = (sh: string) =>
    firstShorts.length > 1 ? `${cap(listAnd(firstShorts))} are tied for first. Start with ${sh}, then run the same kind of pilot on the other.` : "";

  const pilotReview = `Review the results on ${dayFromNow(PILOT_REVIEW_DAYS, now)}, or sooner if two people from either side resign.`;

  // R4 EVIDENCE-BASED FINDING
  const r4 = dominant && !!top?.observedTag;
  trace.push({
    code: "R4",
    matched: r4,
    because: `${domBecause}; evidence majority: ${top?.observedTag ? `${top.observedTag} (${top.evidence[top.observedTag]} of ${top.evidenceRaters})` : "none"}`,
  });
  if (r4 && top) {
    const sh = shortName(top.practice);
    return {
      ...base,
      rule: "R4",
      title: RULES.R4.title,
      headline: `Run a pilot on ${sh} before merging any team.`,
      reason: `${biggest(sh).replace(/\.$/, "")}, and most participants based their rating on evidence or experience, not on assumption.`,
      details: [tieNote(sh), pair].filter(Boolean),
      clash: clashFor(top, biggest(sh), true),
      theory: "evidenceBased",
      verdict,
      next: { title: pilotTitle(top.practice), action: top.practice.pilot ?? GENERIC_PILOT(top.practice.name), review: pilotReview },
      doNotIntegrate: `Do not standardise ${sh} across both companies, or announce the integration timeline, until the pilot has been reviewed.`,
    };
  }

  // R1 ONE CLASH DOMINATES (evidence mixed)
  trace.push({ code: "R1", matched: dominant, because: domBecause });
  if (dominant && top) {
    const sh = shortName(top.practice);
    return {
      ...base,
      rule: "R1",
      title: RULES.R1.title,
      headline: `Address ${sh} before integrating anything else.`,
      reason: `${cap(sh)} is the biggest reported difference, but the ratings mix evidence, estimates and guesses. This is where the cost lands first.`,
      details: [tieNote(sh), pair, evLine].filter(Boolean),
      clash: clashFor(top, biggest(sh), true),
      verdict,
      next: { title: pilotTitle(top.practice), action: top.practice.pilot ?? GENERIC_PILOT(top.practice.name), review: pilotReview },
      doNotIntegrate: `Do not merge teams that depend on ${sh}, or announce a common process for it, until both sides agree how it will work.`,
    };
  }

  // R2 with no gap at all: report it plainly, never a ranked list of 0% differences.
  if (!top) {
    trace.push({ code: "R2", matched: true, because: "Total weighted gap is 0: both companies scored every practice the same" });
    return {
      ...base,
      rule: "R2",
      title: NO_GAP.title,
      headline: NO_GAP.headline,
      reason: NO_GAP.reason,
      details: [],
      clash: null,
      verdict: { withheld: false, text: predictionVerdict(a, s) },
      next: { title: NO_GAP.pilotTitle, action: NO_GAP.action, review: `Re-run Quorum on ${dayFromNow(28, now)} (after four weeks), or sooner if two people from either side resign.` },
      doNotIntegrate: NO_GAP.doNotIntegrate,
    };
  }

  // R2 BROADLY SPREAD - no single winner
  const three = a.ranked.slice(0, 3);
  trace.push({ code: "R2", matched: true, because: `No practice is above both thresholds. ${domBecause}` });
  return {
    ...base,
    rule: "R2",
    title: RULES.R2.title,
    headline: "This is not one clash, it is a general difference in working style.",
    reason: three.length
      ? `No single practice explains it. The largest differences are ${listAnd(three.map((x) => `${shortName(x.practice)} (${pct(x.share as number)})`))}.`
      : "The two companies scored every practice the same.",
    details: ["The risk is the pace of integration, not any single practice."],
    clash: top
      ? clashFor(top, `No single practice dominates. The differences are spread across ${listAnd(three.map((x) => shortName(x.practice)))}.`, false)
      : null,
    verdict: { withheld: false, text: top ? `${verdict.text} No single practice dominates, so this ranking is weak.` : verdict.text },
    next: { title: SPREAD_PILOT_TITLE, action: SPREAD_PILOT, review: `Re-run Quorum on ${dayFromNow(28, now)} (after four weeks), or sooner if two people from either side resign.` },
    doNotIntegrate: "Do not announce a single fix or a full integration date: no one practice explains the difference.",
  };
}

export const evidenceText = evidencePhrase;
