// Setup rules, defined once from LIMITS, with a specific message for each problem.
// Used by the setup screen (to block Continue) and by the engine (R0).

import { LIMITS } from "./theory";
import type { QuorumState, Side } from "./types";

const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
export const word = (n: number) => (n >= 0 && n <= 10 ? WORDS[n] : String(n));
export const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export function companyName(s: QuorumState, side: Side) {
  return (side === "A" ? s.companyA : s.companyB).trim() || `Company ${side}`;
}

export function setupIssues(s: QuorumState): string[] {
  const out: string[] = [];
  if (!s.companyA.trim()) out.push("Name Company A.");
  if (!s.companyB.trim()) out.push("Name Company B.");

  s.people.forEach((p, i) => {
    if (!p.name.trim()) out.push(`Give participant ${i + 1} a name.`);
  });
  for (const side of ["A", "B"] as Side[]) {
    const short = LIMITS.MIN_PER_SIDE - s.people.filter((p) => p.side === side).length;
    if (short > 0)
      out.push(`Add ${short === 1 ? "one more participant" : `${word(short)} more participants`} from ${companyName(s, side)}.`);
  }
  const lowTotal = LIMITS.MIN_PEOPLE - s.people.length;
  if (lowTotal > 0 && !out.some((x) => x.startsWith("Add ")))
    out.push(`Add ${word(lowTotal)} more ${plural(lowTotal, "participant", "participants")} (at least ${word(LIMITS.MIN_PEOPLE)} in total).`);
  if (s.people.length > LIMITS.MAX_PEOPLE)
    out.push(`Remove ${word(s.people.length - LIMITS.MAX_PEOPLE)} ${plural(s.people.length - LIMITS.MAX_PEOPLE, "participant", "participants")} (at most ${word(LIMITS.MAX_PEOPLE)}).`);
  if (s.people.filter((p) => p.role === "LEADER").length < LIMITS.MIN_LEADERS) out.push("Mark at least one participant as a leader.");

  const lowP = LIMITS.MIN_PRACTICE_LIST - s.practices.length;
  if (lowP > 0) out.push(`Add ${lowP === 1 ? "one more practice" : `${word(lowP)} more practices`} (at least ${word(LIMITS.MIN_PRACTICE_LIST)}).`);
  if (s.practices.length > LIMITS.MAX_PRACTICE_LIST)
    out.push(`Remove ${word(s.practices.length - LIMITS.MAX_PRACTICE_LIST)} practices (at most ${word(LIMITS.MAX_PRACTICE_LIST)}).`);
  s.practices.forEach((p, i) => {
    if (!p.name.trim()) out.push(`Give practice ${i + 1} a name.`);
    else if (!p.low.trim() || !p.high.trim()) out.push(`Describe what 1 and 5 mean for '${p.name}'.`);
  });
  return out;
}
