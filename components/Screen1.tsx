"use client";

import {
  CONDITION_MODEL,
  CONDITIONS,
  DECISION_TYPE_MODEL,
  DECISION_TYPES,
  PROGRAMMED_CAPTION,
  PROGRAMMED_PANEL_TITLE,
} from "@/lib/theory";
import type { Condition, DecisionType, QuorumState } from "@/lib/types";
import { DeadlineTimes, toLocalInput } from "./time";
import { Blocked, Button, Caption, Card, Field, H2, inputCls } from "./ui";

type Props = { s: QuorumState; update: (p: Partial<QuorumState>) => void };

const pick = (active: boolean) =>
  `w-full rounded-xl border-2 p-4 text-left transition sm:p-5 ${
    active ? "border-accent bg-panel2" : "border-line bg-panel hover:border-mute"
  }`;

export default function Screen1({ s, update }: Props) {
  const blockers = [
    !s.decisionType && "Choose programmed or nonprogrammed",
    !s.question.trim() && "Write what you are deciding",
    !s.condition && "Choose the decision condition",
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-6">
      <Card>
        <H2 tag="a">Is this decision programmed or nonprogrammed?</H2>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(DECISION_TYPES) as DecisionType[]).map((k) => (
            <button key={k} className={pick(s.decisionType === k)} onClick={() => update({ decisionType: k })}>
              <span className="block text-2xl font-extrabold">{DECISION_TYPES[k].name}</span>
              <span className="mt-2 block text-lg">{DECISION_TYPES[k].definition}</span>
              <span className="mt-2 block text-sm text-mute">e.g. {DECISION_TYPES[k].example}</span>
            </button>
          ))}
        </div>
        <Caption model={DECISION_TYPE_MODEL}>{PROGRAMMED_CAPTION}</Caption>
      </Card>

      {s.decisionType === "PROGRAMMED" && <ProgrammedPanel s={s} update={update} />}

      {s.decisionType === "NONPROGRAMMED" && (
        <>
          <Card>
            <H2 tag="b">What are you deciding?</H2>
            <Field label="One sentence. Required." hint={`${s.question.length} characters`}>
              <input
                className={`${inputCls} text-lg`}
                value={s.question}
                maxLength={180}
                placeholder="Do we launch in Lithuania first, or go straight to the UK?"
                onChange={(e) => update({ question: e.target.value })}
              />
            </Field>
          </Card>

          <Card>
            <H2 tag="c">Decision condition</H2>
            <div className="grid gap-3 sm:grid-cols-3">
              {(Object.keys(CONDITIONS) as Condition[]).map((k) => (
                <button key={k} className={pick(s.condition === k)} onClick={() => update({ condition: k })}>
                  <span className="block text-xl font-extrabold">{CONDITIONS[k].name}</span>
                  <span className="mt-2 block">{CONDITIONS[k].definition}</span>
                  <span className="mt-2 block text-sm text-accent">{CONDITIONS[k].effect}</span>
                </button>
              ))}
            </div>
            <Caption model={CONDITION_MODEL}>This choice controls scoring and the expected-value panel. It stays in the header.</Caption>
          </Card>

          <Card>
            <H2 tag="d">Deadline</H2>
            <Field label="Date and time (in your own time zone)">
              <input
                type="datetime-local"
                className={`${inputCls} text-lg`}
                value={toLocalInput(s.deadlineUtc)}
                onChange={(e) =>
                  update({ deadlineUtc: e.target.value ? new Date(e.target.value).toISOString() : undefined })
                }
              />
            </Field>
            <DeadlineTimes s={s} />
          </Card>

          <div className="flex flex-col items-end">
            <Button disabled={blockers.length > 0} onClick={() => update({ step: 2 })}>
              Continue to set up
            </Button>
            <Blocked items={blockers} />
          </div>
        </>
      )}
    </div>
  );
}

function ProgrammedPanel({ s, update }: Props) {
  const p = s.programmed;
  const set = (x: Partial<typeof p>) => update({ programmed: { ...p, ...x } });
  const ready = p.rule.trim().length > 0 && p.owner.trim().length > 0;
  if (p.finishedAt)
    return (
      <Card className="border-accent">
        <p className="text-sm font-bold uppercase tracking-wider text-accent">Rule record</p>
        <p className="mt-2 text-2xl font-extrabold">{p.rule}</p>
        <p className="mt-2 text-lg">Owner: {p.owner}</p>
        <p className="text-sm text-mute">Recorded {new Date(p.finishedAt).toLocaleString()}</p>
        <p className="mt-3">This is no longer a group decision. {p.owner} applies the rule. The group does not discuss it again.</p>
        <Caption>{PROGRAMMED_CAPTION}</Caption>
        <Button variant="outline" className="mt-4" onClick={() => set({ finishedAt: undefined })}>
          Edit the rule
        </Button>
      </Card>
    );
  return (
    <Card className="border-accent">
      <p className="text-2xl font-extrabold leading-snug">{PROGRAMMED_PANEL_TITLE}</p>
      <div className="mt-4 grid gap-4">
        <Field label="The rule">
          <textarea
            rows={2}
            className={inputCls}
            value={p.rule}
            placeholder="Any expense under 50 EUR is approved by the person who needs it."
            onChange={(e) => set({ rule: e.target.value })}
          />
        </Field>
        <Field label="The owner">
          <input className={inputCls} value={p.owner} placeholder="Kasia" onChange={(e) => set({ owner: e.target.value })} />
        </Field>
      </div>
      <Caption>{PROGRAMMED_CAPTION}</Caption>
      <div className="mt-4 flex justify-end">
        <Button disabled={!ready} onClick={() => set({ finishedAt: new Date().toISOString() })}>
          Finish
        </Button>
      </div>
    </Card>
  );
}
