// Shared types. No UI imports here.

export type DecisionType = "PROGRAMMED" | "NONPROGRAMMED";
export type Condition = "CERTAINTY" | "RISK" | "UNCERTAINTY";
export type LensId = "structural" | "human" | "political" | "symbolic";

export interface Member {
  id: string;
  name: string;
  country: string;
  timezone: string; // IANA, e.g. "Europe/Vilnius"
}

export interface Option {
  id: string;
  name: string;
  description: string;
}

export interface Criterion {
  id: string;
  name: string;
  weight: number; // percent, all criteria total exactly 100
}

/** memberId -> optionId -> criterionId -> score 1..5. A missing key means "not scored". */
export type Scores = Record<string, Record<string, Record<string, number>>>;

/** Under RISK only. memberId -> optionId -> estimate. Missing means "not entered". */
export interface RiskEstimate {
  probability?: number; // 0..100
  payoff?: number;
}
export type RiskInputs = Record<string, Record<string, RiskEstimate>>;

export interface ProgrammedRecord {
  rule: string;
  owner: string;
  finishedAt?: string;
}

export interface QuorumState {
  v: 1;
  step: 0 | 1 | 2 | 3 | 4 | 5;
  decisionType?: DecisionType;
  programmed: ProgrammedRecord;
  question: string;
  condition?: Condition;
  deadlineUtc?: string; // ISO string in UTC
  members: Member[];
  devilsAdvocateId?: string;
  lenses: Record<LensId, string>;
  options: Option[];
  criteria: Criterion[];
  criteriaLocked: boolean;
  scores: Scores;
  risk: RiskInputs;
  submitted: string[]; // member ids who pressed "pass to next"
  scoringIndex: number;
  revealed: boolean;
  daCase: string;
  daSubmitted: boolean;
  escalationTrigger: string;
  acks: Record<string, string>; // memberId -> ISO timestamp
  sample?: { variant: "R1" | "R4" };
}
