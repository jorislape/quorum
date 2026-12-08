// CHOOSE. Reads the analysis from scoring.ts and applies the rules. First match wins. No UI imports.
// Order: R0 -> R3 -> R4 -> R1 -> R2 (see ENGINE_ORDER_NOTE in theory.ts).

import { analyse, fmt1, leaders, personComplete, type Analysis, type PracticeStat } from "./scoring";
import { DEFAULT_REVISIT, EVIDENCE, GENERIC_TEST, LIMITS, RULES, T, THEORY } from "./theory";
import type { QuorumState } from "./types";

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

export interface Finding {
  rule: RuleCode;
  ruleName: string;
  headline: string;
  reason: string;
  details: string[];
  missing: MissingItem[];
  experiment?: Experiment;
  theory?: keyof typeof THEORY; // which definition the finding card shows
  refusedToRank: boolean;
  doNotIntegrate: string;
  revisitDefault: string;
  verdict: string; // overconfidence verdict, one sentence
  evidenceLine: string;
  trace: RuleCheck[];
  analysis: Analysis;
}

const pct = (n: number) => `${Math.round(n)}%`;
const conf = (n: number | null) => (n === null ? "?" : Number.isInteger(n) ? String(n) : n.toFixed(1));
const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function weekFromNow(now = new Date()) {
  const d = new Date(now.getTime() + 7 * 24 * 3600 * 1000);
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(d);
}

export function names(s: QuorumState) {
  return { A: s.companyA.trim() || "Company A", B: s.companyB.trim() || "Company B" };
}

export function evidenceText(x: PracticeStat) {
  const n = x.evidenceRaters;
  return `${x.evidence.CERTAINTY} of ${n} ${EVIDENCE.CERTAINTY.name.toLowerCase()}, ${x.evidence.RISK} of ${n} ${EVIDENCE.RISK.name.toLowerCase()}, ${x.evidence.UNCERTAINTY} of ${n} ${EVIDENCE.UNCERTAINTY.name.toLowerCase()}`;
}

/** Everything that blocks a finding, with whose it is. Empty list = ready. */
export function missingInputs(s: QuorumState): MissingItem[] {
  const out: MissingItem[] = [];
  const n = names(s);
  for (const side of ["A", "B"] as const) {
    const count = s.people.filter((p) => p.side === side).length;
    if (count < T.MIN_PER_SIDE)
      out.push({ what: `Only ${count} people from ${n[side]}; need at least ${T.MIN_PER_SIDE}`, whose: "Facilitator" });
  }
  if (!leaders(s).length) out.push({ what: "Nobody is marked as a leader", whose: "Facilitator" });
  const named = s.practices.filter((p) => p.name.trim()).length;
  if (named < T.MIN_PRACTICES) out.push({ what: `Only ${named} practices; need at least ${T.MIN_PRACTICES}`, whose: "Facilitator" });
  for (const l of leaders(s))
    if (!s.predictions[l.id]?.lockedAt) out.push({ what: "Prediction not filed", whose: l.name });
  for (const p of s.people) {
    if (personComplete(s, p.id) && s.submitted.includes(p.id)) continue;
    const left = s.practices.filter((pr) => {
      const r = s.ratings[p.id]?.[pr.id];
      return !(typeof r?.how === "number" && typeof r?.matters === "number" && r?.evidence);
    }).length;
    out.push({
      what: left ? `${left} of ${s.practices.length} practices not scored` : "Scores not submitted",
      whose: p.name,
    });
  }
  return out;
}

export function verdictFor(rule: RuleCode, a: Analysis): string {
  const c = conf(a.meanConfidence);
  const expected = a.mostPicked.map((p) => lc(p.name)).join(" and ") || "nothing";
  if (rule === "R0") return "Predictions stay sealed until every input is in.";
  if (rule === "R3")
    return `Your leaders were ${c} out of 5 confident. Nobody can say yet whether they were right: the largest gap is on a practice most raters are assuming.`;
  if (rule === "R2")
    return `Your leaders were ${c} out of 5 confident that one practice would clash most. There is no single clash - the difference is spread across practices. They expected ${expected}.`;
  const top = lc(a.top!.practice.name);
  const hits = a.leaders.filter((l) => l.namedTop).length;
  if (hits === 0)
    return `Your leaders were ${c} out of 5 confident and named the wrong practice. They expected ${expected}; the real clash is ${top}.`;
  if (hits === a.leaders.length) return `Your leaders were right: they named ${top}, with confidence ${c} out of 5.`;
  return `Your leaders were split: ${hits} of ${a.leaders.length} named ${top}, the real clash. Their average confidence was ${c} out of 5.`;
}

export function decide(s: QuorumState, now = new Date()): Finding {
  const a = analyse(s);
  const n = names(s);
  const trace: RuleCheck[] = [];
  const base = { analysis: a, trace, missing: [] as MissingItem[], details: [] as string[], refusedToRank: false, revisitDefault: DEFAULT_REVISIT };

  // R0 NOT READY
  const missing = missingInputs(s);
  trace.push({ code: "R0", matched: missing.length > 0, because: missing.length ? `${missing.length} input(s) missing` : "All inputs present" });
  if (missing.length)
    return {
      ...base,
      rule: "R0",
      ruleName: RULES.R0.name,
      headline: "Not enough evidence to say where these cultures clash.",
      reason: "Quorum shows no clash map, no ranking and no finding until every input is in.",
      missing,
      doNotIntegrate: "Do not merge any team, standardise any process or announce an integration plan until every missing item above is filled.",
      revisitDefault: `Re-run this as soon as the missing inputs are filled, at the latest by ${weekFromNow(now)}.`,
      verdict: verdictFor("R0", a),
      evidenceLine: "Evidence: not assessed yet.",
      refusedToRank: true,
    };

  const top = a.top;
  const topName = top ? `'${top.practice.name}'` : "";
  const means = top ? `${n.A} ${fmt1(top.meanA)} -> ${n.B} ${fmt1(top.meanB)}` : "";
  const evLine = top ? `Evidence on ${topName}: ${evidenceText(top)}.` : "Evidence: no clash to assess.";

  // R3 TOO UNCERTAIN TO RANK - checked before anything is ranked
  const r3 = !!top && top.uncertainFlag;
  trace.push({
    code: "R3",
    matched: r3,
    because: top ? `${pct(top.uncertainPct)} of raters tagged the largest gap UNCERTAINTY (refuse at ${T.UNCERTAIN_MAJORITY}%+)` : "No gap between the companies",
  });
  if (r3 && top) {
    const highSide = (top.meanB ?? 0) >= (top.meanA ?? 0) ? "B" : "A";
    const lowSide = highSide === "B" ? "A" : "B";
    const highMean = highSide === "B" ? top.meanB : top.meanA;
    const lowMean = highSide === "B" ? top.meanA : top.meanB;
    const by = weekFromNow(now);
    return {
      ...base,
      rule: "R3",
      ruleName: RULES.R3.name,
      headline: "You are assuming, not observing.",
      reason: `${pct(top.uncertainPct)} of raters said they are assuming how one practice works. Quorum will not name it as your clash or rank it until you have observed it.`,
      experiment: {
        hypothesis: `'${top.practice.name}' is closer to '${top.practice.high}' at ${n[highSide]} (guessed ${fmt1(highMean)}) than at ${n[lowSide]} (guessed ${fmt1(lowMean)}).`,
        test: `${top.practice.test ?? GENERIC_TEST}.`.replace(/^./, (c) => c.toUpperCase()),
        success: `If the observed gap between the two offices is 2 points or more on the 1-5 anchors, the clash is real. If it is under 1 point, it was an assumption.`,
        by: `You will know by ${by}.`,
      },
      theory: "experiments",
      refusedToRank: true,
      doNotIntegrate: `Do not standardise, merge or announce a common rule for '${top.practice.name}' until the experiment has a result.`,
      revisitDefault: `Re-run this on ${by}, after the experiment.`,
      verdict: verdictFor("R3", a),
      evidenceLine: evLine,
    };
  }

  const dominant = !!top && (top.share as number) >= T.CONCENTRATION && (top.importance as number) >= T.MATERIAL_IMPORTANCE;
  const domBecause = top
    ? `${topName} holds ${pct(top.share as number)} of the clash (needs ${T.CONCENTRATION}%+) and importance ${fmt1(top.importance)} (needs ${T.MATERIAL_IMPORTANCE}+)`
    : "No gap";
  const pair = a.furthest
    ? `Furthest apart: ${a.furthest.a.name} (${n.A}) scored ${a.furthest.scoreA}, ${a.furthest.b.name} (${n.B}) scored ${a.furthest.scoreB}.`
    : "";

  // R4 EVIDENCE-BASED FINDING
  const r4 = dominant && !!top?.observedTag;
  trace.push({
    code: "R4",
    matched: r4,
    because: `${domBecause}; evidence majority: ${top?.observedTag ? `${top.observedTag} (${top.evidence[top.observedTag]} of ${top.evidenceRaters})` : "none"}`,
  });
  if (r4 && top) {
    const tag = top.observedTag!;
    return {
      ...base,
      rule: "R4",
      ruleName: RULES.R4.name,
      headline: `Write one shared rule for '${top.practice.name}' and run it in both companies before merging any team.`,
      reason: `${pct(top.share as number)} of the clash sits here (${means}), and it matters ${fmt1(top.importance)} out of 5.`,
      details: [
        `It rests on: ${top.evidence[tag]} of ${top.evidenceRaters} raters tagged it ${EVIDENCE[tag].name.toUpperCase()} - "${EVIDENCE[tag].question}" Everyone from both companies scored it.`,
        `The rule must say where on the scale you will sit: 1 = ${top.practice.low}, 5 = ${top.practice.high}.`,
        pair,
      ].filter(Boolean),
      theory: "evidenceBased",
      refusedToRank: false,
      doNotIntegrate: `Do not merge teams or announce the integration timeline until the shared rule for '${top.practice.name}' has run for 4 weeks.`,
      verdict: verdictFor("R4", a),
      evidenceLine: evLine,
    };
  }

  // R1 ONE CLASH DOMINATES (evidence mixed)
  trace.push({ code: "R1", matched: dominant, because: domBecause });
  if (dominant && top)
    return {
      ...base,
      rule: "R1",
      ruleName: RULES.R1.name,
      headline: `Address '${top.practice.name}' before integrating anything else.`,
      reason: `${pct(top.share as number)} of the clash sits here: ${means}. Importance ${fmt1(top.importance)} out of 5.`,
      details: [pair, `${evLine} No single evidence type has a majority, so treat the size of the gap as estimated.`, "This is where the cost lands first."].filter(
        Boolean
      ),
      refusedToRank: false,
      doNotIntegrate: `Do not merge teams that depend on '${top.practice.name}', or announce a common process for it, until both sides agree how it will work.`,
      verdict: verdictFor("R1", a),
      evidenceLine: evLine,
    };

  // R2 BROADLY SPREAD
  const three = a.ranked.slice(0, 3);
  trace.push({ code: "R2", matched: true, because: `No practice is above both thresholds. ${domBecause}` });
  return {
    ...base,
    rule: "R2",
    ruleName: RULES.R2.name,
    headline: "This is not one clash, it is a general difference in working style.",
    reason: three.length
      ? `The top three: ${three.map((x) => `'${x.practice.name}' ${pct(x.share as number)}`).join(", ")}.`
      : "The two companies scored every practice the same.",
    details: [
      "The risk is the pace of integration, not any single practice.",
      "Slow the merge sequence: merge one team first, run it for a month, and re-run Quorum before merging the next.",
    ],
    refusedToRank: false,
    doNotIntegrate: "Do not merge more than one team at a time, and do not announce a full integration date.",
    verdict: verdictFor("R2", a),
    evidenceLine: evLine,
  };
}

export const PICK_COUNT = LIMITS.PICKS;
