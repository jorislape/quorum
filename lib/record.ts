// Plain-text record for the group chat. Short lines, one fact each, no tables, no idioms.

import type { Decision } from "./decision";
import { CHAT_COPY_MAX_CHARS, CONDITIONS } from "./theory";
import type { QuorumState } from "./types";

export function chatCopy(s: QuorumState, d: Decision, trigger: string): string {
  const scores = d.analysis.totals
    .map((t) => `${t.name}: ${t.total === null ? "not scored" : `${t.total.toFixed(2)} of 5`}`)
    .join("\n");
  const da = s.members.find((m) => m.id === s.devilsAdvocateId);
  const deadline = s.deadlineUtc
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC", timeZoneName: "short" }).format(new Date(s.deadlineUtc))
    : "";
  const required = [
    "DECISION RECORD (Quorum)",
    `Question: ${s.question}`,
    `Decision: ${d.headline}`,
    `Reason: ${d.reason.split(". Expected value")[0].replace(/\.$/, "")}.`,
    `Condition: ${s.condition ? CONDITIONS[s.condition].name : "not set"}.`,
    "Weighted scores:",
    scores,
    `We will NOT: ${d.doNotYet.replace(/^Do not /, "")}`,
    `Revisit: ${trigger}`,
  ];
  const optional = [
    deadline && `Deadline: ${deadline}.`,
    da && s.daSubmitted && `Case against was written by ${da.name}.`,
    "Please open the record and confirm you read it.",
  ].filter(Boolean) as string[];
  let text = required.join("\n");
  for (const line of optional) if ((text + "\n" + line).length <= CHAT_COPY_MAX_CHARS) text += "\n" + line;
  if (text.length > CHAT_COPY_MAX_CHARS) text = text.slice(0, CHAT_COPY_MAX_CHARS - 3) + "...";
  return text;
}
