// Every model name, definition, threshold and threshold label the UI shows lives here.
// Components and the engine read these constants. Nothing theoretical is hardcoded elsewhere.

import type { Condition, DecisionType, LensId } from "./types";

/* ---------- Thresholds (the engine uses exactly these numbers) ---------- */

export const MIN_MEMBERS = 2;
export const MAX_MEMBERS = 6;
export const MIN_OPTIONS = 2;
export const MAX_OPTIONS = 4;
export const MIN_CRITERIA = 3;
export const MAX_CRITERIA = 6;
export const CLEAR_MARGIN = 15; // leader vs runner-up, % relative
export const TIE_BAND = 7; // within this %, criteria do not discriminate
export const CONCENTRATION = 40; // one criterion's % share of total disagreement
export const MATERIAL_WEIGHT = 20; // that criterion must also carry this % weight
export const AGREEMENT_MAX_SPREAD = 1; // a criterion is "agreed" if no option has a spread above this
export const DA_MIN_CHARS = 80;
export const CHAT_COPY_MAX_CHARS = 900;
export const SCORE_MIN = 1;
export const SCORE_MAX = 5;

export const THRESHOLD_LABELS = {
  MIN_MEMBERS: `MIN_MEMBERS = ${MIN_MEMBERS}: at least ${MIN_MEMBERS} people must score`,
  MIN_CRITERIA: `MIN_CRITERIA = ${MIN_CRITERIA}: at least ${MIN_CRITERIA} criteria`,
  CLEAR_MARGIN: `CLEAR_MARGIN = ${CLEAR_MARGIN}%: the leader must beat the runner-up by ${CLEAR_MARGIN}% or more`,
  TIE_BAND: `TIE_BAND = ${TIE_BAND}%: inside ${TIE_BAND}%, the criteria do not separate the top two`,
  CONCENTRATION: `CONCENTRATION = ${CONCENTRATION}%: one criterion holds ${CONCENTRATION}% or more of all disagreement`,
  MATERIAL_WEIGHT: `MATERIAL_WEIGHT = ${MATERIAL_WEIGHT}%: and that criterion carries ${MATERIAL_WEIGHT}% or more of the weight`,
  AGREEMENT_MAX_SPREAD: `AGREEMENT = spread of ${AGREEMENT_MAX_SPREAD} point or less on every option`,
  DA_MIN_CHARS: `${DA_MIN_CHARS} characters minimum`,
} as const;

/* ---------- Model: programmed vs nonprogrammed decisions ---------- */

export const DECISION_TYPE_MODEL = "Programmed vs nonprogrammed decisions";
export const DECISION_TYPES: Record<DecisionType, { name: string; definition: string; example: string }> = {
  PROGRAMMED: {
    name: "Programmed",
    definition:
      "A repetitive, well-defined decision. A rule or procedure can make it the same way every time.",
    example: "Who reviews a pull request. How we split a refund. Which day the weekly call is.",
  },
  NONPROGRAMMED: {
    name: "Nonprogrammed",
    definition:
      "A new, poorly structured decision with important consequences. No rule exists, so the team must decide.",
    example: "Which market to launch in. Whether to take an investor. Whether to pivot.",
  },
};
export const PROGRAMMED_PANEL_TITLE =
  "This decision already has a rule. Write the rule once, assign an owner, and stop bringing it to the group.";
export const PROGRAMMED_CAPTION =
  "Programmed decisions handled by rule - this is what stops the same argument repeating in the chat.";

/* ---------- Model: decision conditions ---------- */

export const CONDITION_MODEL = "Certainty, risk and uncertainty";
export const CONDITIONS: Record<Condition, { name: string; definition: string; effect: string }> = {
  CERTAINTY: {
    name: "Certainty",
    definition: "All the information is available. The outcome of each option is known.",
    effect: "No probabilities. Expected value is not applicable.",
  },
  RISK: {
    name: "Risk",
    definition:
      "Outcomes are not certain, but the team can estimate the probability of success for each option.",
    effect: "Each scorer enters a probability and a payoff. Expected value is computed.",
  },
  UNCERTAINTY: {
    name: "Uncertainty",
    definition:
      "The team knows its goal, but cannot put a probability on the outcomes. Information is missing.",
    effect: "Probability inputs are disabled. Expected value is refused, not guessed.",
  },
};
export const EV_MODEL = "Expected value";
export const EV_DEFINITION = "Expected value = probability of success x payoff. It only exists under risk.";
export const EV_REFUSAL = "Not computable - probabilities are unknown under uncertainty";
export const EV_REFUSAL_EXPLAIN =
  "Quorum will not invent a probability. Any number here would be a guess dressed up as a calculation.";
export const EV_NOT_APPLICABLE = "Not applicable - outcomes are known.";
export const PROBABILITY_DISABLED_REASON =
  "Disabled: under uncertainty the team cannot assign probabilities.";

/* ---------- Model: the four lenses (Bolman & Deal's four frames) ---------- */

export const LENS_MODEL = "The four lenses (Bolman & Deal's four frames)";
export const LENSES: { id: LensId; name: string; prompt: string }[] = [
  {
    id: "structural",
    name: "Structural lens",
    prompt: "Who owns this decision, who does the work, and which plan or deadline does it change?",
  },
  {
    id: "human",
    name: "Human resource lens",
    prompt: "What does each member need to commit to this - skills, time, energy?",
  },
  {
    id: "political",
    name: "Political lens",
    prompt: "Who gains or loses, which resources are scarce, and whose support do we need?",
  },
  {
    id: "symbolic",
    name: "Symbolic lens",
    prompt: "What does this decision say about who we are as a team and what we stand for?",
  },
];

/* ---------- Model: decision matrix ---------- */

export const MATRIX_MODEL = "Weighted decision matrix";
export const MATRIX_DEFINITION =
  "Each cell is the team mean (1-5). Weighted total = sum of (mean x weight). Criteria are weighted before scoring.";
export const CRITERIA_LOCK_CAPTION =
  "Criteria are locked before anyone scores, so the team decides what matters before it knows who wins.";
export const DIVERGING_CAPTION = "Each option's weighted total against the team mean. Left = worse, right = better.";

/* ---------- Model: groupthink ---------- */

export const GROUPTHINK_MODEL = "Groupthink";
export const GROUPTHINK_DEFINITION =
  "Groupthink: the tendency of group members to suppress their own doubts and go along with the group to keep the peace.";
export const HIDDEN_SCORING_CAPTION =
  "Hidden scoring means the loudest voice cannot anchor the room, and quiet members are counted equally.";

/* ---------- Disagreement ---------- */

export const DISAGREEMENT_MODEL = "Disagreement map (spread = highest score - lowest score)";
export const DISAGREEMENT_CAVEAT = "This shows where you disagree, not who is right.";

/* ---------- Model: devil's advocate ---------- */

export const DA_MODEL = "Devil's advocate";
export const DA_DEFINITION =
  "Devil's advocate: one member is assigned to argue against the preferred option, so its weaknesses are said out loud before commitment.";
export const DA_ROLE_CAPTION =
  "The devil's advocate is a role, not an opinion. Rotate it so nobody becomes 'the negative one'.";

/* ---------- Model: escalation of commitment ---------- */

export const ESCALATION_MODEL = "Escalation of commitment";
export const ESCALATION_DEFINITION =
  "Escalation of commitment: continuing to invest in a decision after evidence shows it is failing.";
export const ESCALATION_CAPTION = "A decision nobody can revisit becomes a sunk cost people defend.";

/* ---------- Engine rules (names shown in the decision card) ---------- */

export const RULES = {
  R0: { code: "R0", name: "NOT READY" },
  R1: { code: "R1", name: "SETTLE THE CRITERION FIRST" },
  R2: { code: "R2", name: "CRITERIA DO NOT DISCRIMINATE" },
  R3: { code: "R3", name: "COMMIT PROVISIONALLY" },
  R4: { code: "R4", name: "COMMIT" },
} as const;

export const R1_CONFLICT_LINE =
  "The argument is about the criterion, not the option - this is what turns into conflict in a group chat.";

/* ---------- Record / chat ---------- */

export const CHAT_COPY_CAPTION =
  "Plain text, one fact per line, no tables, no idioms - written to survive being read in a second language.";
export const ACK_CAPTION = "Each member confirms they have read the record. This closes the loop the group chat never closes.";

/* ---------- Every model and the screen it lives on (used by the README and the app footer) ---------- */

export const MODEL_MAP: { model: string; screen: string }[] = [
  { model: DECISION_TYPE_MODEL, screen: "Screen 1 - Classify (a)" },
  { model: CONDITION_MODEL, screen: "Screen 1 - Classify (c), header chip, Screens 3 and 4" },
  { model: LENS_MODEL, screen: "Screen 2 - Set up (b)" },
  { model: MATRIX_MODEL, screen: "Screen 2 (d, e) and Screen 4 (a)" },
  { model: GROUPTHINK_MODEL, screen: "Screen 3 - Independent scoring" },
  { model: EV_MODEL, screen: "Screen 4 (b)" },
  { model: DA_MODEL, screen: "Screen 2 (a) and Screen 4 (d)" },
  { model: ESCALATION_MODEL, screen: "Screen 4 (e) and Screen 5" },
];
