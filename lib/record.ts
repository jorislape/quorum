// Plain-text record for the group chat. Short lines, one fact each, no tables, no idioms.

import { evidenceText, names, type Finding } from "./decision";
import { fmt1 } from "./scoring";
import { CHAT_COPY_MAX_CHARS } from "./theory";
import type { QuorumState } from "./types";

export function chatCopy(s: QuorumState, f: Finding, trigger: string): string {
  const n = names(s);
  const top = f.analysis.top;
  const required = [
    "CULTURE CLASH RECORD (Quorum)",
    `Merger: ${n.A} and ${n.B}.`,
    `Finding: ${f.headline}`,
    `Rule: ${f.rule} ${f.ruleName.toLowerCase()}.`,
    `Do NOT integrate yet: ${f.doNotIntegrate.replace(/^Do not /, "")}`,
    `Revisit: ${trigger}`,
  ];
  const optional: string[] = [];
  if (f.experiment) optional.push(`Test: ${f.experiment.test}`, f.experiment.by);
  if (top && f.rule !== "R3" && f.rule !== "R0") {
    optional.push(`Top practice: ${top.practice.name}.`, `${n.A}: ${fmt1(top.meanA)} of 5. ${n.B}: ${fmt1(top.meanB)} of 5.`);
    optional.push(`Scale: 1 = ${top.practice.low}. 5 = ${top.practice.high}.`);
  }
  if (top && f.rule !== "R0") optional.push(`Evidence: ${evidenceText(top)}.`);
  optional.push(`Leaders: ${f.verdict}`, "Please open the record and confirm you read it.");

  let text = required.slice(0, 4).join("\n");
  const tail = required.slice(4).join("\n");
  for (const line of optional)
    if ((text + "\n" + line + "\n" + tail).length <= CHAT_COPY_MAX_CHARS) text += "\n" + line;
  text += "\n" + tail;
  return text.length > CHAT_COPY_MAX_CHARS ? text.slice(0, CHAT_COPY_MAX_CHARS - 3) + "..." : text;
}
