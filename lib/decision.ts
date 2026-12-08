// CHOOSE. Reads the analysis from scoring.ts and applies R0-R4. First match wins. No UI imports.

import { analyse, cellOf, relativeMargin, type Analysis } from "./scoring";
import {
  CLEAR_MARGIN,
  CONCENTRATION,
  CONDITIONS,
  DA_MIN_CHARS,
  LENSES,
  MATERIAL_WEIGHT,
  MIN_CRITERIA,
  MIN_MEMBERS,
  MIN_OPTIONS,
  R1_CONFLICT_LINE,
  RULES,
  TIE_BAND,
  AGREEMENT_MAX_SPREAD,
} from "./theory";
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

export interface Decision {
  rule: RuleCode;
  ruleName: string;
  headline: string;
  reason: string;
  details: string[];
  missing: MissingItem[];
  rankingMeaningful: boolean;
  optionId?: string;
  optionName?: string;
  doNotYet: string;
  escalationDefault: string;
  evLine: string;
  trace: RuleCheck[];
  analysis: Analysis;
}

const fmt = (n: number, d = 2) => n.toFixed(d);
const pct = (n: number) => `${Math.round(n)}%`;

export function revisitDate(s: QuorumState): string {
  const base = s.deadlineUtc ? new Date(s.deadlineUtc) : new Date();
  const d = new Date(base.getTime() + 30 * 24 * 3600 * 1000);
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(d);
}

/** Everything that blocks a decision, with whose it is. Empty list = ready. */
export function missingInputs(s: QuorumState): MissingItem[] {
  const out: MissingItem[] = [];
  if (!s.question.trim()) out.push({ what: "The decision question is empty", whose: "Facilitator" });
  if (!s.condition) out.push({ what: "Decision condition not chosen", whose: "Facilitator" });
  if (s.members.length < MIN_MEMBERS)
    out.push({ what: `Only ${s.members.length} member(s); need at least ${MIN_MEMBERS}`, whose: "Facilitator" });
  if (s.criteria.length < MIN_CRITERIA)
    out.push({ what: `Only ${s.criteria.length} criteria; need at least ${MIN_CRITERIA}`, whose: "Team" });
  if (s.options.length < MIN_OPTIONS)
    out.push({ what: `Only ${s.options.length} option(s); need at least ${MIN_OPTIONS}`, whose: "Team" });
  if (!s.criteriaLocked) out.push({ what: "Criteria are not locked", whose: "Team" });
  for (const l of LENSES)
    if (!s.lenses[l.id]?.trim()) out.push({ what: `${l.name} unanswered`, whose: "Team" });
  const cells = s.options.length * s.criteria.length;
  for (const m of s.members) {
    let have = 0;
    let riskMissing = 0;
    for (const o of s.options) {
      for (const c of s.criteria) if (typeof s.scores[m.id]?.[o.id]?.[c.id] === "number") have++;
      if (s.condition === "RISK") {
        const r = s.risk[m.id]?.[o.id];
        if (typeof r?.probability !== "number" || typeof r?.payoff !== "number") riskMissing++;
      }
    }
    if (have < cells) out.push({ what: `${cells - have} of ${cells} scores not scored`, whose: m.name });
    if (riskMissing)
      out.push({ what: `Probability or payoff missing for ${riskMissing} option(s)`, whose: m.name });
  }
  const da = s.members.find((m) => m.id === s.devilsAdvocateId);
  if (!da) out.push({ what: "No devil's advocate assigned", whose: "Facilitator" });
  else if (!s.daSubmitted || s.daCase.trim().length < DA_MIN_CHARS)
    out.push({ what: `Devil's advocate case not filed (${DA_MIN_CHARS}+ characters)`, whose: da.name });
  return out;
}

export function decide(s: QuorumState): Decision {
  const a = analyse(s);
  const trace: RuleCheck[] = [];
  const date = revisitDate(s);

  const evLine = (leaderId?: string): string => {
    if (s.condition === "CERTAINTY") return "Expected value: not applicable under certainty.";
    if (s.condition === "UNCERTAINTY") return "Expected value: not computable under uncertainty.";
    if (!a.ev) return "Expected value: not computed.";
    const done = a.ev.filter((r) => r.ev !== null);
    if (done.length < a.ev.length) return "Expected value: not computed - some estimates are missing.";
    const evLeader = [...done].sort((x, y) => (y.ev as number) - (x.ev as number))[0];
    if (!leaderId) return `Expected value favours ${evLeader.name}.`;
    return evLeader.optionId === leaderId
      ? `Expected value agrees: ${evLeader.name} also has the highest EV.`
      : `Expected value disagrees: it favours ${evLeader.name}.`;
  };

  const base = { analysis: a, trace, missing: [] as MissingItem[], details: [] as string[] };

  // R0 NOT READY
  const missing = missingInputs(s);
  trace.push({
    code: "R0",
    matched: missing.length > 0,
    because: missing.length ? `${missing.length} input(s) missing` : "All inputs present",
  });
  if (missing.length) {
    return {
      ...base,
      rule: "R0",
      ruleName: RULES.R0.name,
      headline: "Not enough input to decide.",
      reason: "Quorum does not rank or recommend until every input is in.",
      missing,
      rankingMeaningful: false,
      doNotYet: "Do not rank, vote on or announce any option until every missing item above is filled.",
      escalationDefault: `Revisit if the missing inputs are not filled by ${date}.`,
      evLine: "Expected value: not shown until inputs are complete.",
    };
  }

  const top = a.disagreement[0];
  const leader = a.ranked[0];
  const runner = a.ranked[1];
  const margin = leader && runner ? relativeMargin(leader.total as number, runner.total as number) : Infinity;

  // R1 SETTLE THE CRITERION FIRST
  const r1 = !!top && a.totalDisagreement > 0 && top.share >= CONCENTRATION && top.weight >= MATERIAL_WEIGHT;
  trace.push({
    code: "R1",
    matched: r1,
    because: top
      ? `Top disagreement '${top.name}' holds ${pct(top.share)} (needs ${CONCENTRATION}%+) and weighs ${top.weight}% (needs ${MATERIAL_WEIGHT}%+)`
      : "No disagreement",
  });
  if (r1) {
    const p = a.furthestApart;
    const pair = p
      ? `${p.a.name} and ${p.b.name} are furthest apart on '${top.name}': ${p.a.name} ${p.scoresA
          .map((x) => `${x.option} ${x.score}`)
          .join(", ")}; ${p.b.name} ${p.scoresB.map((x) => `${x.option} ${x.score}`).join(", ")}.`
      : "";
    return {
      ...base,
      rule: "R1",
      ruleName: RULES.R1.name,
      headline: `Settle '${top.name}' before deciding anything else.`,
      reason: `${pct(top.share)} of your disagreement is about '${top.name}', which carries ${top.weight}% of the weight.`,
      details: [
        `Answer this question together: What does '${top.name}' mean for this decision, as one number you can check? Agree the number, then re-score '${top.name}' only.`,
        pair,
        "The ranking is not yet meaningful. Do not read the matrix as an answer.",
        R1_CONFLICT_LINE,
      ].filter(Boolean),
      rankingMeaningful: false,
      doNotYet: `Do not choose between the options until '${top.name}' is defined and re-scored.`,
      escalationDefault: `Revisit if '${top.name}' is not defined and re-scored by ${date}.`,
      evLine: evLine(),
    };
  }

  // R2 CRITERIA DO NOT DISCRIMINATE
  const r2 = !!runner && margin <= TIE_BAND;
  trace.push({
    code: "R2",
    matched: r2,
    because: runner
      ? `${leader.name} leads ${runner.name} by ${fmt(margin, 1)}% (tie if ${TIE_BAND}% or less)`
      : "Only one scored option",
  });
  if (r2) {
    const gaps = s.criteria
      .map((c) => ({
        c,
        gap: Math.abs((cellOf(a.cells, leader.optionId, c.id).mean ?? 0) - (cellOf(a.cells, runner.optionId, c.id).mean ?? 0)),
      }))
      .sort((x, y) => x.gap - y.gap);
    const weakest = gaps[0].c;
    return {
      ...base,
      rule: "R2",
      ruleName: RULES.R2.name,
      headline: "Your criteria cannot separate these two options.",
      reason: `${leader.name} (${fmt(leader.total as number)}) and ${runner.name} (${fmt(runner.total as number)}) are ${fmt(margin, 1)}% apart - inside the ${TIE_BAND}% tie band.`,
      details: [
        `Add the one criterion that would separate ${leader.name} from ${runner.name}, lock it, and re-score only that criterion.`,
        `Or run the cheapest test that shows a real difference between them in under one week.`,
        `Likely missing dimension: '${weakest.name}' has the smallest spread between the two options (${fmt(gaps[0].gap)} points). The difference you care about is probably not captured there.`,
      ],
      rankingMeaningful: false,
      doNotYet: `Do not pick by vote, by coin or by who argues longest, and do not start building either option.`,
      escalationDefault: `Revisit if the separating test has no result by ${date}.`,
      evLine: evLine(),
    };
  }

  const clear = margin >= CLEAR_MARGIN;
  // the two highest-weighted criteria where the leader beat the runner-up
  const wonOn = [...s.criteria]
    .sort((x, y) => y.weight - x.weight)
    .filter(
      (c) =>
        !runner || (cellOf(a.cells, leader.optionId, c.id).mean as number) > (cellOf(a.cells, runner.optionId, c.id).mean as number)
    )
    .slice(0, 2);
  const wonText = wonOn.length ? wonOn.map((c) => `'${c.name}' (${c.weight}%)`).join(" and ") : "no single criterion";

  // R3 COMMIT PROVISIONALLY
  const r3Uncertain = clear && s.condition === "UNCERTAINTY";
  const r3Narrow = !clear; // between TIE_BAND and CLEAR_MARGIN: a lead, but not a clear one
  trace.push({
    code: "R3",
    matched: r3Uncertain || r3Narrow,
    because: r3Narrow
      ? `Lead of ${fmt(margin, 1)}% is above ${TIE_BAND}% but below the ${CLEAR_MARGIN}% clear margin`
      : `Clear lead (${fmt(margin, 1)}%), condition is ${CONDITIONS[s.condition!].name.toLowerCase()}`,
  });
  if (r3Uncertain || r3Narrow) {
    const findOut = [...a.disagreement].sort((x, y) => y.weight * y.spreadSum - x.weight * x.spreadSum)[0];
    const fromTo = r3Uncertain ? "convert this from uncertainty to risk first" : "confirm the lead first";
    return {
      ...base,
      rule: "R3",
      ruleName: RULES.R3.name,
      headline: `Commit to ${leader.name}, and ${fromTo}.`,
      reason: r3Uncertain
        ? `${leader.name} leads by ${fmt(margin, 1)}%, but under uncertainty nobody can put a probability on the outcome.`
        : `${leader.name} leads by ${fmt(margin, 1)}%: real, but below the ${CLEAR_MARGIN}% clear margin.`,
      details: [
        `Find out one thing: '${findOut.name}' - the highest weight (${findOut.weight}%) with the widest spread (${findOut.spreadSum} points).`,
        `Success condition: one hard fact about '${findOut.name}' (a number, a quote, a test result), every member re-scores it, and ${leader.name} still leads by ${CLEAR_MARGIN}% or more.`,
        `It won on ${wonText}.`,
      ],
      rankingMeaningful: true,
      optionId: leader.optionId,
      optionName: leader.name,
      doNotYet: `Do not spend money or announce ${leader.name} publicly until the success condition is met.`,
      escalationDefault: `Revisit if we have no hard fact about '${findOut.name}' by ${date}.`,
      evLine: evLine(leader.optionId),
    };
  }

  // R4 COMMIT
  trace.push({
    code: "R4",
    matched: true,
    because: `Clear lead of ${fmt(margin, 1)}% (${CLEAR_MARGIN}%+), condition is ${CONDITIONS[s.condition!].name.toLowerCase()}`,
  });
  const ev = evLine(leader.optionId);
  return {
    ...base,
    rule: "R4",
    ruleName: RULES.R4.name,
    headline: `Commit to ${leader.name}.`,
    reason: `It won on ${wonText}, and leads by ${fmt(margin, 1)}%. ${ev}`,
    details: [
      `Weighted total ${fmt(leader.total as number)} vs ${runner ? `${runner.name} ${fmt(runner.total as number)}` : "no runner-up"}.`,
      `Agreement: you agree on ${a.agreedCount} of ${a.disagreement.length} criteria (spread of ${AGREEMENT_MAX_SPREAD} or less).`,
    ],
    rankingMeaningful: true,
    optionId: leader.optionId,
    optionName: leader.name,
    doNotYet: `Do not reopen the other options in the group chat before the escalation trigger fires.`,
    escalationDefault: `Revisit if ${leader.name} has fewer than 20 signups by ${date}.`,
    evLine: ev,
  };
}
