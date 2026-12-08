// The demo. One click fills everything and lands on Screen 4.
// R4: leaders predict "deadlines" with confidence 4; the real clash is "approvals" at ~72%, tagged RISK.
// R3: the same gaps, but most raters admit they are assuming how approvals work.
// R2: the gaps are flattened, so no single practice dominates.

import { DEFAULT_PRACTICES } from "./theory";
import type { Evidence, Person, QuorumState, Ratings, SampleVariant } from "./types";
import { emptyState } from "./state";

const people: Person[] = [
  { id: "tomas", name: "Tomas", side: "A", role: "LEADER" },
  { id: "rasa", name: "Rasa", side: "A", role: "STAFF" },
  { id: "ieva", name: "Ieva", side: "A", role: "STAFF" },
  { id: "klaus", name: "Klaus", side: "B", role: "LEADER" },
  { id: "anna", name: "Anna", side: "B", role: "STAFF" },
  { id: "lukas", name: "Lukas", side: "B", role: "STAFF" },
];

type Six<X> = [X, X, X, X, X, X]; // tomas, rasa, ieva | klaus, anna, lukas
const R: Evidence = "RISK";
const C: Evidence = "CERTAINTY";
const U: Evidence = "UNCERTAINTY";

const how: Record<SampleVariant | "base", Record<string, Six<number>>> = {
  base: {
    approve: [1, 1, 2, 5, 4, 4],
    feedback: [2, 2, 2, 2, 3, 2],
    disagree: [3, 2, 3, 3, 3, 3],
    autonomy: [2, 2, 2, 2, 2, 3],
    meetings: [3, 3, 3, 4, 3, 3],
    deadlines: [2, 2, 2, 1, 2, 2],
    info: [2, 2, 2, 2, 2, 2],
  },
  R4: {},
  R3: {},
  R2: {
    approve: [2, 2, 3, 3, 3, 3],
    feedback: [2, 2, 2, 3, 3, 2],
    disagree: [2, 2, 3, 3, 3, 3],
    autonomy: [2, 2, 2, 3, 3, 2],
    meetings: [3, 3, 3, 4, 4, 3],
    deadlines: [2, 2, 2, 1, 2, 2],
    info: [2, 2, 2, 2, 2, 3],
  },
};

const matters: Record<string, Six<number>> = {
  approve: [5, 5, 4, 5, 5, 4],
  feedback: [3, 3, 3, 3, 3, 3],
  disagree: [3, 3, 3, 3, 3, 3],
  autonomy: [3, 3, 3, 3, 3, 3],
  meetings: [3, 3, 3, 3, 3, 3],
  deadlines: [4, 4, 4, 4, 4, 4],
  info: [3, 3, 3, 3, 3, 3],
};

const evidence: Record<string, Six<Evidence>> = {
  approve: [R, R, C, R, R, U],
  feedback: [R, R, R, C, R, R],
  disagree: [R, U, R, R, R, C],
  autonomy: [C, R, R, R, R, R],
  meetings: [C, C, R, C, R, R],
  deadlines: [R, R, R, R, C, R],
  info: [R, R, U, R, R, R],
};
const approveUncertain: Six<Evidence> = [U, U, R, U, U, C];

function buildRatings(variant: SampleVariant): Ratings {
  const h = { ...how.base, ...how[variant] };
  const out: Ratings = {};
  people.forEach((p, i) => {
    out[p.id] = {};
    for (const pr of DEFAULT_PRACTICES)
      out[p.id][pr.id] = {
        how: h[pr.id][i],
        matters: matters[pr.id][i],
        evidence: (variant === "R3" && pr.id === "approve" ? approveUncertain : evidence[pr.id])[i],
      };
  });
  return out;
}

export function sampleState(variant: SampleVariant = "R4"): QuorumState {
  const locked = "2026-12-08T08:00:00.000Z";
  return {
    ...emptyState(),
    step: 4,
    companyA: "Kodas",
    companyB: "Brenner Software",
    people,
    practices: DEFAULT_PRACTICES,
    predictions: {
      tomas: { practiceIds: ["deadlines", "meetings"], confidence: 4, lockedAt: locked },
      klaus: { practiceIds: ["deadlines", "feedback"], confidence: 4, lockedAt: locked },
    },
    ratings: buildRatings(variant),
    submitted: people.map((p) => p.id),
    revealed: true,
    sample: { variant },
  };
}
