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
  MIN_PRACTICES: 6, // team decision: 6-8 practices, matching the setup screen
  CONCENTRATION: 40, // top practice's % share of total clash
  MATERIAL_IMPORTANCE: 3.5, // its mean importance, out of 5
  UNCERTAIN_MAJORITY: 50, // % of raters tagging it UNCERTAINTY
} as const;

/* ---------- Setup limits: defined once, used by setup, validation, the engine and explanations ---------- */
export const LIMITS = {
  MIN_PEOPLE: 4,
  MAX_PEOPLE: 8,
  MIN_PER_SIDE: T.MIN_PER_SIDE,
  MIN_LEADERS: 1,
  MIN_PRACTICE_LIST: T.MIN_PRACTICES,
  MAX_PRACTICE_LIST: 8,
  PICKS: 2,
} as const;
export const LIMITS_SENTENCE = `${LIMITS.MIN_PEOPLE}-${LIMITS.MAX_PEOPLE} participants, at least ${LIMITS.MIN_PER_SIDE} from each company and at least ${LIMITS.MIN_LEADERS} leader. ${LIMITS.MIN_PRACTICE_LIST}-${LIMITS.MAX_PRACTICE_LIST} practices.`;

/* ---------- Every threshold, with its number and what it means ---------- */
export const THRESHOLD_LABELS = {
  MIN_PER_SIDE: `MIN_PER_SIDE = ${T.MIN_PER_SIDE}: at least ${T.MIN_PER_SIDE} people from each company`,
  MIN_PRACTICES: `MIN_PRACTICES = ${T.MIN_PRACTICES}: at least ${T.MIN_PRACTICES} practices scored`,
  PEOPLE: `Participants: ${LIMITS.MIN_PEOPLE}-${LIMITS.MAX_PEOPLE}, at least ${LIMITS.MIN_LEADERS} leader`,
  CONCENTRATION: `CONCENTRATION = ${T.CONCENTRATION}%: one practice holds ${T.CONCENTRATION}% or more of the total clash`,
  MATERIAL_IMPORTANCE: `MATERIAL_IMPORTANCE = ${T.MATERIAL_IMPORTANCE}: and people rate it ${T.MATERIAL_IMPORTANCE} out of 5 or higher for importance`,
  UNCERTAIN_MAJORITY: `UNCERTAIN_MAJORITY = ${T.UNCERTAIN_MAJORITY}%: if ${T.UNCERTAIN_MAJORITY}% or more of raters tag a practice UNCERTAINTY, it is assumed, not observed`,
  EVIDENCE_MAJORITY: `Evidence majority = ${T.UNCERTAIN_MAJORITY}%: a finding needs ${T.UNCERTAIN_MAJORITY}% or more of raters on CERTAINTY or on RISK`,
} as const;

/* ---------- Scales ---------- */
export const SCALE = [1, 2, 3, 4, 5] as const;
export const IMPORTANCE_LABELS = { low: "barely matters", high: "matters a lot" } as const;
export const CONFIDENCE_LABELS = { low: "a guess", high: "certain" } as const;

export const EVIDENCE: Record<Evidence, { name: string; question: string; did: string }> = {
  CERTAINTY: { name: "Certainty", question: "We have evidence for how this actually works here.", did: "cited evidence" },
  RISK: { name: "Risk", question: "We can estimate it from experience.", did: "estimated from experience" },
  UNCERTAINTY: { name: "Uncertainty", question: "We are assuming.", did: "were unsure" },
};

export const SIDE_LABEL: Record<Side, string> = { A: "Company A", B: "Company B" };
export const ROLE_LABEL: Record<Role, string> = { LEADER: "leader", STAFF: "staff" };

/* ---------- The practices, each with a 1-to-5 anchor pair so scores are comparable ---------- */
export const DEFAULT_PRACTICES: Practice[] = [
  {
    id: "approve",
    short: "decision approvals",
    pilot: "For the next ten routine decisions, agree who can approve each one. Track approval time and how many decisions are reopened.",
    name: "How decisions get approved",
    low: "one person decides on the spot",
    high: "formal sign-off by several",
    test: "shadow three approval decisions in each office this week and record how many people signed off",
  },
  {
    id: "feedback",
    short: "feedback",
    pilot: "For the next ten reviews between the two companies, agree one feedback format. Track how many comments need a follow-up question.",
    name: "How feedback is given",
    low: "blunt and direct",
    high: "indirect and softened",
    test: "collect three recent code or document reviews from each office and rate their tone on the anchors",
  },
  {
    id: "disagree",
    short: "disagreement",
    pilot: "In the next four mixed meetings, ask each person for one objection before deciding. Track how many objections are raised in the room versus afterwards.",
    name: "How disagreement is expressed",
    low: "openly challenged in the room",
    high: "raised privately afterwards",
    test: "sit in on two meetings per office this week and count challenges made in the room versus afterwards",
  },
  {
    id: "autonomy",
    short: "junior autonomy",
    pilot: "For the next two weeks, write down which decisions juniors may take alone. Track how many times they still check first, and how many mistakes follow.",
    name: "How much autonomy juniors have",
    low: "act without asking",
    high: "check before acting",
    test: "ask three juniors per office to log every time they checked with someone before acting, for three days",
  },
  {
    id: "meetings",
    short: "meetings",
    pilot: "For the next six mixed meetings, use one shared agenda and a three-line written follow-up. Track how many actions are done by the next meeting.",
    name: "How meetings run",
    low: "loose, decided in the room",
    high: "agenda, minutes, follow-ups",
    test: "collect the last five meeting invites from each office and count agendas and written follow-ups",
  },
  {
    id: "deadlines",
    short: "deadlines",
    pilot: "For the next ten shared deadlines, agree in writing whether each one is firm or flexible. Track how many move, and by how many days.",
    name: "How deadlines are treated",
    low: "a firm commitment",
    high: "a moving target",
    test: "pull the last ten deadlines from each office's tracker and count how many moved",
  },
  {
    id: "info",
    short: "information sharing",
    pilot: "For the next two weeks, put all project documents for one mixed team in one shared folder. Track how many access requests are needed.",
    name: "How information is shared",
    low: "default open to everyone",
    high: "shared on a need-to-know basis",
    test: "check the access settings on ten shared documents in each office",
  },
];
export const GENERIC_PILOT = (name: string) =>
  `For the next two weeks, agree one shared way of handling '${name}' in one mixed team. Track where it breaks down.`;
export const PILOT_TITLES: Record<string, string> = {
  approve: "Pilot a shared approval process",
  feedback: "Pilot one feedback format",
  disagree: "Pilot open objections in meetings",
  autonomy: "Pilot written decision rights for juniors",
  meetings: "Pilot one meeting format",
  deadlines: "Pilot firm and flexible deadlines",
  info: "Pilot one shared folder",
};
export const GENERIC_PILOT_TITLE = (short: string) => `Pilot one shared way of handling ${short}`;
export const NO_GAP = {
  title: "No differences detected",
  headline: "No differences detected in the scores.",
  reason: "Both companies scored every practice the same, so there is no clash to rank.",
  pilotTitle: "Check again after the first joint project",
  action: "Keep both ways of working for now. After the first mixed team has worked together for four weeks, re-run Quorum to see if differences appear in practice.",
  doNotIntegrate: "Do not treat equal scores as proof the cultures match: do not announce a full integration date until the re-run.",
  kicker: "Biggest gap: none detected",
} as const;
export const SPREAD_PILOT_TITLE = "Pilot one mixed team first";
export const EXPERIMENT_TITLE = "Run one cheap experiment first";
export const SPREAD_PILOT =
  "Merge one mixed team first and run it for four weeks. Each week, note which practice caused friction, then re-run Quorum.";
export const PILOT_REVIEW_DAYS = 14;
export const EXPERIMENT_DAYS = 7;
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
  R0: { code: "R0", name: "NOT READY", title: "Not enough input yet" },
  R1: { code: "R1", name: "ONE CLASH DOMINATES", title: "One clash dominates" },
  R2: { code: "R2", name: "BROADLY SPREAD", title: "The differences are spread out" },
  R3: { code: "R3", name: "TOO UNCERTAIN TO RANK", title: "Too uncertain to rank" },
  R4: { code: "R4", name: "EVIDENCE-BASED FINDING", title: "Evidence-based finding" },
} as const;
export const OWNER_REQUIRED = "Choose who will run this next step.";
export const OWNER_REQUIRED_RECORD = "The record is not final until someone owns the next step. Choose an owner to unlock the record, the group-chat copy and the share link.";
export const NEXT_STEP_CAPTION = "A pilot the team can run, with one owner and a date to look at the results again.";

/* ---------- Every model and the screen it lives on (app footer and README) ---------- */
export const MODEL_MAP: { model: string; screen: string }[] = [
  { model: THEORY.overconfidence.name, screen: "Screen 2 - Predict (sealed predictions); Screen 4 (b) - predictions against the evidence" },
  { model: THEORY.groupthink.name, screen: "Screen 3 - Score (hidden, one person at a time)" },
  { model: THEORY.uncertainty.name, screen: "Screen 3 - evidence tag per practice; Screen 4 (c) - what the ratings were based on" },
  { model: THEORY.experiments.name, screen: "Screen 4 (a) - when most ratings are assumed, the experiment replaces the ranking" },
  { model: THEORY.evidenceBased.name, screen: "Screen 4 (a) - what the ratings were based on; Screen 4 (d) - the pilot" },
  { model: THEORY.escalation.name, screen: "Screen 4 (d) and Screen 5 - every next step has an owner and a review date" },
];
