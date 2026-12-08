// The demo. One click fills everything and lands on Screen 4.
// R1: ~61% of disagreement sits on "Speed to launch". R4: the team agrees, Lithuania wins clearly.

import type { Condition, QuorumState, Scores } from "./types";
import { emptyState } from "./state";

const members = [
  { id: "ruta", name: "Rūta", country: "Lithuania", timezone: "Europe/Vilnius" },
  { id: "mia", name: "Mia", country: "Portugal", timezone: "Europe/Lisbon" },
  { id: "kasia", name: "Kasia", country: "Poland", timezone: "Europe/Warsaw" },
  { id: "felix", name: "Felix", country: "Germany", timezone: "Europe/Berlin" },
];

const options = [
  { id: "lt", name: "Lithuania first", description: "Launch in Vilnius and Kaunas, then expand after 6 months." },
  { id: "uk", name: "Straight to the UK", description: "Skip the home market and launch in London directly." },
];

const criteria = [
  { id: "speed", name: "Speed to launch", weight: 30 },
  { id: "market", name: "Market size", weight: 25 },
  { id: "cost", name: "Cost to enter", weight: 20 },
  { id: "know", name: "Team knows the market", weight: 15 },
  { id: "reg", name: "Regulatory effort", weight: 10 },
];

// [ruta, mia, kasia, felix]
type Grid = Record<string, Record<string, [number, number, number, number]>>;

const shared: Grid = {
  lt: { market: [2, 2, 3, 2], cost: [5, 5, 5, 5], know: [5, 4, 5, 5], reg: [4, 4, 4, 4] },
  uk: { market: [5, 5, 5, 4], cost: [2, 1, 2, 2], know: [2, 2, 2, 2], reg: [3, 3, 4, 3] },
};

const speedR1 = { lt: [5, 2, 5, 1], uk: [1, 5, 2, 5] } as const; // spread 4 + 4 = 8 of 13 total
const speedR4 = { lt: [5, 4, 5, 5], uk: [2, 2, 1, 2] } as const; // team agrees

function buildScores(variant: "R1" | "R4"): Scores {
  const speed = variant === "R1" ? speedR1 : speedR4;
  const out: Scores = {};
  members.forEach((m, i) => {
    out[m.id] = {};
    for (const o of options) {
      out[m.id][o.id] = { speed: speed[o.id as "lt" | "uk"][i] };
      for (const c of Object.keys(shared[o.id])) out[m.id][o.id][c] = shared[o.id][c][i];
    }
  });
  return out;
}

const risk = {
  ruta: { lt: { probability: 75, payoff: 60000 }, uk: { probability: 30, payoff: 130000 } },
  mia: { lt: { probability: 70, payoff: 55000 }, uk: { probability: 35, payoff: 140000 } },
  kasia: { lt: { probability: 80, payoff: 65000 }, uk: { probability: 25, payoff: 120000 } },
  felix: { lt: { probability: 75, payoff: 60000 }, uk: { probability: 30, payoff: 130000 } },
};

export function sampleState(variant: "R1" | "R4" = "R1", condition: Condition = "RISK"): QuorumState {
  return {
    ...emptyState(),
    step: 4,
    decisionType: "NONPROGRAMMED",
    question: "Do we launch our app in Lithuania first, or go straight to the UK?",
    condition,
    deadlineUtc: "2026-12-18T15:00:00.000Z",
    members,
    devilsAdvocateId: "mia",
    lenses: {
      structural: "Rūta owns the launch plan. The choice moves the beta date and who runs support.",
      human: "Felix needs UK legal help; Rūta and Kasia can run a Lithuanian launch alone.",
      political: "Our angel investor prefers the UK. Our only marketing budget is 4,000 EUR.",
      symbolic: "Lithuania first says we build from home; UK first says we aim big from day one.",
    },
    options,
    criteria,
    criteriaLocked: true,
    scores: buildScores(variant),
    risk,
    submitted: members.map((m) => m.id),
    scoringIndex: members.length,
    revealed: true,
    daCase:
      "Lithuania is a market of 2.8 million people. Winning it teaches us little about UK users, where the money is. Six months in Vilnius gives a UK competitor time to take the space we want, and our investor may read it as a lack of ambition.",
    daSubmitted: true,
    escalationTrigger: "",
    acks: {},
    sample: { variant },
  };
}
