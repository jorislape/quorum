// Plain-text record for the group chat. Short lines, one fact each, no tables, no idioms.
// Every sentence here is the same string the screens show (from decide()), so chat and screen match.

import { names, type Finding } from "./decision";
import { CHAT_COPY_MAX_CHARS } from "./theory";
import type { QuorumState } from "./types";

/** The record can be finalised, copied or shared only when the next step has an owner who is a participant. */
export function hasOwner(s: QuorumState) {
  return !!s.nextOwnerId && s.people.some((p) => p.id === s.nextOwnerId);
}

export function nextStep(s: QuorumState, f: Finding) {
  const owner = s.people.find((p) => p.id === s.nextOwnerId);
  return {
    action: s.nextAction || f.next.action,
    owner: owner ? owner.name : "not chosen yet",
    review: s.revisitTrigger || f.next.review,
  };
}

export function chatCopy(s: QuorumState, f: Finding): string {
  const n = names(s);
  const step = nextStep(s, f);
  const c = f.clash;
  // [line, priority] - lower priority numbers are dropped first if the text runs over the limit
  const lines: [string, number][] = [
    ["Quorum record", 9],
    [`Merger: ${n.A} and ${n.B}.`, 9],
    [`Finding: ${f.headline}`, 9],
  ];
  if (c) {
    lines.push([c.headline, 3]);
    if (c.sides && c.scale)
      lines.push([`Scores: ${c.sides.map((x) => `${x.company} ${x.mean.toFixed(1)}`).join(", ")} (1 = ${c.scale.low}, 5 = ${c.scale.high}).`, 7]);
    // Same facts as the screen's share and evidence lines, in their shortest form.
    lines.push([`Share: ${c.shareShort}`, 6], [`Ratings: ${c.evidenceShort}`, 6]);
  }
  if (f.experiment) lines.push([`Hypothesis: ${f.experiment.hypothesis}`, 4]);
  lines.push(
    [`Leaders: ${f.verdict.text}`, 7],
    [`Next step: ${step.action}`, 9],
    [`Owner: ${step.owner}.`, 9],
    [step.review, 9],
    [f.doNotIntegrate, 9],
    ["Please open the record and confirm you read it.", 1]
  );
  // Drop the least important line, one at a time, until the text fits.
  let keep = lines;
  while (keep.map((l) => l[0]).join("\n").length > CHAT_COPY_MAX_CHARS) {
    const lowest = Math.min(...keep.map((l) => l[1]));
    if (lowest >= 9) break;
    const i = keep.map((l) => l[1]).lastIndexOf(lowest);
    keep = keep.filter((_, j) => j !== i);
  }
  const text = keep.map((l) => l[0]).join("\n");
  return text.length > CHAT_COPY_MAX_CHARS ? text.slice(0, CHAT_COPY_MAX_CHARS - 3) + "..." : text;
}
