// Shared types. No UI imports here.

export type Side = "A" | "B";
export type Role = "LEADER" | "STAFF";
export type Evidence = "CERTAINTY" | "RISK" | "UNCERTAINTY";

export interface Person {
  id: string;
  name: string;
  side: Side;
  role: Role;
}

export interface Practice {
  id: string;
  name: string;
  low: string; // anchor for 1
  high: string; // anchor for 5
  test?: string; // a cheap way to observe this practice (used by R3)
  short?: string; // plain short name for sentences, e.g. "decision approvals"
  pilot?: string; // a small pilot for this practice (used by R4 and R1)
}

/** One person's answer on one practice. A missing field means "not scored", never 0. */
export interface Rating {
  how?: number; // 1..5, how it works here today
  matters?: number; // 1..5, how much this matters
  evidence?: Evidence;
}

/** personId -> practiceId -> rating */
export type Ratings = Record<string, Record<string, Rating>>;

export interface Prediction {
  practiceIds: string[]; // exactly two
  confidence?: number; // 1..5
  lockedAt?: string; // ISO; set on submit, never editable after
}

export interface QuorumState {
  v: 2;
  step: 0 | 1 | 2 | 3 | 4 | 5;
  companyA: string;
  companyB: string;
  people: Person[];
  practices: Practice[];
  predictions: Record<string, Prediction>; // leaderId -> prediction
  ratings: Ratings;
  submitted: string[]; // people who pressed "pass to next"
  revealed: boolean;
  revisitTrigger: string; // the review date or trigger for the next step
  nextAction: string; // "" = use the engine's suggestion
  nextOwnerId?: string;
  acks: Record<string, string>; // personId -> ISO timestamp
  sample?: { variant: SampleVariant };
}

export type SampleVariant = "R4" | "R3" | "R2";
