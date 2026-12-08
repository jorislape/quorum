// Every model name, definition, threshold and threshold label the UI shows lives here.
// Components and the engine read these constants. Nothing theoretical is hardcoded elsewhere.

import type { Evidence, Practice, Role, Side } from "./types";

export const THEORY = {
  uncertainty: {
    name: "Decisions under uncertainty",
    def: "When outcomes cannot be estimated, the honest response is to buy information, not to rank options.",
  },
  overconfidence: {
    name: "Overconfidence",
    def: "Decision makers are more certain of their judgement than their accuracy justifies.",
  },
  groupthink: {
    name: "Groupthink",
    def: "A group's desire for agreement overrides realistic appraisal of the situation.",
  },
  escalation: {
    name: "Escalation of commitment",
    def: "Continuing to invest in a failing course of action to justify what was already spent.",
  },
  experiments: {
    name: "Hypotheses and cheap experiments",
    def: "State what you believe, then buy the cheapest evidence that could prove it wrong.",
  },
  evidenceBased: {
    name: "Evidence-based decisions",
    def: "Acting on observed data rather than on assumption or seniority.",
  },
} as const;

export const T = {
  MIN_PER_SIDE: 2,
  MIN_PRACTICES: 5,
  CONCENTRATION: 40, // top practice's % share of total clash
  MATERIAL_IMPORTANCE: 3.5, // its mean importance, out of 5
  UNCERTAIN_MAJORITY: 50, // % of raters tagging it UNCERTAINTY
} as const;

/* ---------- Limits for the input screens ---------- */
export const LIMITS = { MIN_PEOPLE: 3, MAX_PEOPLE: 8, MIN_PRACTICE_LIST: 6, MAX_PRACTICE_LIST: 8, PICKS: 2 } as const;

/* ---------- Every threshold, with its number and what it means ---------- */
export const THRESHOLD_LABELS = {
  MIN_PER_SIDE: `MIN_PER_SIDE = ${T.MIN_PER_SIDE}: at least ${T.MIN_PER_SIDE} people from each company`,
  MIN_PRACTICES: `MIN_PRACTICES = ${T.MIN_PRACTICES}: at least ${T.MIN_PRACTICES} practices scored`,
  CONCENTRATION: `CONCENTRATION = ${T.CONCENTRATION}%: one practice holds ${T.CONCENTRATION}% or more of the total clash`,
  MATERIAL_IMPORTANCE: `MATERIAL_IMPORTANCE = ${T.MATERIAL_IMPORTANCE}: and people rate it ${T.MATERIAL_IMPORTANCE} out of 5 or higher for importance`,
  UNCERTAIN_MAJORITY: `UNCERTAIN_MAJORITY = ${T.UNCERTAIN_MAJORITY}%: if ${T.UNCERTAIN_MAJORITY}% or more of raters tag a practice UNCERTAINTY, it is assumed, not observed`,
  EVIDENCE_MAJORITY: `Evidence majority = ${T.UNCERTAIN_MAJORITY}%: a finding needs ${T.UNCERTAIN_MAJORITY}% or more of raters on CERTAINTY or on RISK`,
} as const;

/* ---------- Scales ---------- */
export const SCALE = [1, 2, 3, 4, 5] as const;
export const IMPORTANCE_LABELS = { low: "barely matters", high: "matters a lot" } as const;
export const CONFIDENCE_LABELS = { low: "a guess", high: "certain" } as const;

export const EVIDENCE: Record<Evidence, { name: string; question: string }> = {
  CERTAINTY: { name: "Certainty", question: "We have evidence for how this actually works here." },
  RISK: { name: "Risk", question: "We can estimate it from experience." },
  UNCERTAINTY: { name: "Uncertainty", question: "We are assuming." },
};

export const SIDE_LABEL: Record<Side, string> = { A: "Company A", B: "Company B" };
export const ROLE_LABEL: Record<Role, string> = { LEADER: "leader", STAFF: "staff" };

/* ---------- The practices, each with a 1-to-5 anchor pair so scores are comparable ---------- */
export const DEFAULT_PRACTICES: Practice[] = [
  {
    id: "approve",
    name: "How decisions get approved",
    low: "one person decides on the spot",
    high: "formal sign-off by several",
    test: "shadow three approval decisions in each office this week and record how many people signed off",
  },
  {
    id: "feedback",
    name: "How feedback is given",
    low: "blunt and direct",
    high: "indirect and softened",
    test: "collect three recent code or document reviews from each office and rate their tone on the anchors",
  },
  {
    id: "disagree",
    name: "How disagreement is expressed",
    low: "openly challenged in the room",
    high: "raised privately afterwards",
    test: "sit in on two meetings per office this week and count challenges made in the room versus afterwards",
  },
  {
    id: "autonomy",
    name: "How much autonomy juniors have",
    low: "act without asking",
    high: "check before acting",
    test: "ask three juniors per office to log every time they checked with someone before acting, for three days",
  },
  {
    id: "meetings",
    name: "How meetings run",
    low: "loose, decided in the room",
    high: "agenda, minutes, follow-ups",
    test: "collect the last five meeting invites from each office and count agendas and written follow-ups",
  },
  {
    id: "deadlines",
    name: "How deadlines are treated",
    low: "a firm commitment",
    high: "a moving target",
    test: "pull the last ten deadlines from each office's tracker and count how many moved",
  },
  {
    id: "info",
    name: "How information is shared",
    low: "default open to everyone",
    high: "shared on a need-to-know basis",
    test: "check the access settings on ten shared documents in each office",
  },
];
export const GENERIC_TEST = "observe three real cases in each office this week and score what actually happened on the anchors";

/* ---------- Captions ---------- */
export const ANCHOR_CAPTION = "Both ends of every scale are named. This is what makes 'culture' measurable instead of vague.";
export const PREDICT_CAPTION =
  "Leaders commit to a prediction before the evidence arrives, so the app can show them how accurate it was.";
export const HIDDEN_SCORING_CAPTION = "Scores stay hidden so the acquiring side's leaders cannot anchor the room.";
export const CLASH_CAVEAT = "This shows where the two sides differ, not which side is right.";
export const CLASH_FORMULA =
  "Gap = |mean of Company A - mean of Company B| on 'how it works here today'. Weighted clash = gap x mean importance across everyone. Share = weighted clash / total of all weighted clashes.";
export const REVISIT_CAPTION = "An integration plan nobody can revisit becomes a sunk cost people defend.";
export const DEFAULT_REVISIT = "Re-run this in 6 weeks, or sooner if two people from either side resign.";
export const ENGINE_ORDER_NOTE =
  "Order: R0, R3, R4, R1, R2. R3 is checked before anything ranks. R4 is checked before R1: a dominant clash with a clear evidence majority gets a committed action; a dominant clash with mixed evidence can only be named as the place to start.";
export const CHAT_COPY_MAX_CHARS = 900;
export const CHAT_COPY_CAPTION =
  "Plain text, one fact per line, no tables, no idioms - written to survive being read in a second language.";
export const ACK_CAPTION = "Each person confirms they have read the record. This closes the loop the group chat never closes.";

/* ---------- Engine rules ---------- */
export const RULES = {
  R0: { code: "R0", name: "NOT READY" },
  R1: { code: "R1", name: "ONE CLASH DOMINATES" },
  R2: { code: "R2", name: "BROADLY SPREAD" },
  R3: { code: "R3", name: "TOO UNCERTAIN TO RANK" },
  R4: { code: "R4", name: "EVIDENCE-BASED FINDING" },
} as const;

/* ---------- Every model and the screen it lives on (app footer and README) ---------- */
export const MODEL_MAP: { model: string; screen: string }[] = [
  { model: THEORY.overconfidence.name, screen: "Screen 2 - Leaders predict; Screen 4 (b) - the overconfidence panel" },
  { model: THEORY.groupthink.name, screen: "Screen 3 - Everyone scores (hidden, one at a time)" },
  { model: THEORY.uncertainty.name, screen: "Screen 3 - evidence tag per practice; Screen 4 (c) - evidence condition" },
  { model: THEORY.experiments.name, screen: "Screen 4 (d) - the R3 experiment card" },
  { model: THEORY.evidenceBased.name, screen: "Screen 4 (d) - the R4 finding" },
  { model: THEORY.escalation.name, screen: "Screen 4 (d) and Screen 5 - the revisit trigger" },
];
