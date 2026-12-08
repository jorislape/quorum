"use client";

import { useRef, useState } from "react";
import { names, type Finding } from "@/lib/decision";
import { hasOwner } from "@/lib/record";
import {
  CLASH_CAVEAT,
  CLASH_FORMULA,
  ENGINE_ORDER_NOTE,
  EVIDENCE,
  NEXT_STEP_CAPTION,
  OWNER_REQUIRED,
  REVISIT_CAPTION,
  RULES,
  THEORY,
  THRESHOLD_LABELS,
} from "@/lib/theory";
import type { Evidence, QuorumState, SampleVariant } from "@/lib/types";
import { ClashBars, GapDumbbell } from "./charts";
import { Num, Reveal } from "./motion";
import { Button, Caption, Card, H2, inputCls } from "./ui";

type Props = {
  s: QuorumState;
  f: Finding;
  update: (p: Partial<QuorumState>) => void;
  onSample: (v: SampleVariant) => void;
};

export default function Screen4({ s, f, update, onSample }: Props) {
  return (
    <div className="space-y-6">
      {s.sample && <DemoBar v={s.sample.variant} onSample={onSample} />}
      {f.rule === "R0" ? (
        <FindingCard s={s} f={f} update={update} />
      ) : (
        <>
          <Reveal>{f.rule === "R3" ? <ExperimentPanel f={f} /> : <ClashMap s={s} f={f} />}</Reveal>
          <Reveal>
            <Predictions s={s} f={f} />
          </Reveal>
          <Reveal>
            <EvidencePanel f={f} />
          </Reveal>
          <Reveal>
            <FindingCard s={s} f={f} update={update} />
          </Reveal>
        </>
      )}
    </div>
  );
}

function DemoBar({ v, onSample }: { v: SampleVariant; onSample: Props["onSample"] }) {
  const seg = (on: boolean) =>
    `min-h-11 flex-1 rounded-md px-2 text-sm font-semibold ${on ? "bg-accent text-accentink" : "text-mute hover:text-ink"}`;
  return (
    <div className="rounded-xl border border-dashed border-line p-3 sm:p-4">
      <p className="mb-2 text-sm font-semibold text-mute">Sample merger - demo switches</p>
      <div className="flex gap-1 rounded-lg bg-panel p-1">
        <button className={seg(v === "R4")} onClick={() => onSample("R4")}>
          Clear evidence
        </button>
        <button className={seg(v === "R3")} onClick={() => onSample("R3")}>
          Mostly assumed
        </button>
        <button className={seg(v === "R2")} onClick={() => onSample("R2")}>
          Spread out
        </button>
      </div>
    </div>
  );
}

function ClashMap({ s, f }: { s: QuorumState; f: Finding }) {
  const a = f.analysis;
  const c = f.clash;
  return (
    <Card>
      <H2 tag="a">The clash map</H2>
      {c && (
        <>
          <p className="text-2xl font-bold leading-snug sm:text-3xl">{c.headline}</p>
          <div className="mt-4 flex items-end gap-4 border-l-4 border-accent pl-4">
            <p className="text-6xl font-extrabold leading-none text-accent sm:text-7xl">
              <Num value={Math.round(a.top?.share ?? 0)} suffix="%" />
            </p>
            <p className="pb-1 text-sm leading-snug text-mute">
              of the weighted gap:
              <br />
              <span className="font-semibold text-ink">{a.top ? a.top.practice.name.toLowerCase() : "-"}</span>
            </p>
          </div>
          {c.sides && (
            <div className="mt-4 grid grid-cols-2 gap-2">
              {c.sides.map((x) => (
                <div key={x.side} className={`rounded-lg bg-panel2 p-3 ${x.side === "B" ? "border-t-4 border-accent" : "border-t-4 border-ink"}`}>
                  <p className="text-sm font-semibold text-mute">{x.company}</p>
                  <p className="text-4xl font-extrabold">
                    <Num value={x.mean} decimals={1} />
                  </p>
                  <p className="text-sm leading-snug">{x.lean}</p>
                </div>
              ))}
            </div>
          )}
          {c.sides && c.scale && (
            <p className="mt-2 text-sm text-mute">
              Scale: 1 = {c.scale.low}. 5 = {c.scale.high}.
            </p>
          )}
          <p className="num mt-4 text-lg">{c.shareLine}</p>
          <p className="mt-1 text-lg text-mute">{c.evidencePhrase}</p>
        </>
      )}
      <p className="mt-6 text-sm font-semibold text-mute">
        Where each company sits on every practice. White = A ({names(s).A}), amber = B ({names(s).B}). The longer the line, the bigger
        the difference.
      </p>
      <div className="mt-2">
        <GapDumbbell rows={a.ranked} highlightId={f.rule === "R2" ? undefined : a.top?.practice.id} />
      </div>
      <p className="mt-6 text-sm font-semibold text-mute">
        Share of the weighted gap (difference x importance), by practice.
      </p>
      <div className="mt-2">
        <ClashBars rows={a.ranked} ranked highlightId={f.rule === "R2" ? undefined : a.top?.practice.id} />
      </div>
      <p className="mt-4 text-lg font-semibold">{CLASH_CAVEAT}</p>
    </Card>
  );
}

/** R3: the chart and ranking are replaced by the experiment. */
function ExperimentPanel({ f }: { f: Finding }) {
  const e = f.experiment!;
  return (
    <section className="rounded-xl border-2 border-dashed border-accent bg-panel p-4 sm:p-6">
      <H2 tag="a">Ranking withheld</H2>
      <p className="text-2xl font-extrabold leading-snug sm:text-3xl">{f.headline}</p>
      <p className="mt-2 text-lg text-mute">{f.reason}</p>
      <p className="mt-5 text-sm font-bold uppercase tracking-wider text-accent">Run one cheap experiment first</p>
      <div className="mt-2 space-y-2">
        {(
          [
            ["Hypothesis", e.hypothesis],
            ["Test", e.test],
            ["Success condition", e.success],
            ["When", e.by],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="rounded-lg bg-panel2 px-3 py-2">
            <span className="font-bold">{k}: </span>
            {v}
          </div>
        ))}
      </div>
      <Caption model={THEORY.experiments.name}>{THEORY.experiments.def}</Caption>
      <Caption model={THEORY.uncertainty.name}>{THEORY.uncertainty.def}</Caption>
    </section>
  );
}

function Predictions({ s, f }: { s: QuorumState; f: Finding }) {
  const a = f.analysis;
  const w = f.verdict.withheld;
  const label = { first: "ranked first", topTwo: "in the top two", outside: "not in the top two" } as const;
  return (
    <section className="rounded-xl border-2 border-accent bg-panel p-4 sm:p-6">
      <H2 tag="b">Leaders predicted. Here is the evidence.</H2>
      <p className={`text-2xl font-extrabold leading-snug sm:text-3xl ${w ? "text-mute" : ""}`}>{f.verdict.text}</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {a.leaders.map((l) => (
          <div key={l.leader.id} className="rounded-lg bg-panel2 p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className="text-lg font-bold">
                {l.leader.name} <span className="text-sm font-normal text-mute">({names(s)[l.leader.side]})</span>
              </p>
              <p className="num whitespace-nowrap text-sm text-mute">
                confidence <span className="text-xl font-extrabold text-ink">{l.confidence ?? "-"}</span>/5
              </p>
            </div>
            {!w && (
              <div className="num mt-2 grid grid-cols-2 gap-2 text-sm">
                <p className="rounded-md border border-line px-2 py-1">
                  Largest gap: <b className={l.namedTop ? "text-accent" : ""}>{l.namedTop ? "yes" : "no"}</b>
                </p>
                <p className="rounded-md border border-line px-2 py-1">
                  Top two: <b>{l.inTopTwo} of 2</b>
                </p>
              </div>
            )}
            <ul className="mt-2 space-y-1">
              {l.picks.map((p) => (
                <li key={p.practice.id} className={!w && p.status !== "outside" ? "font-semibold text-accent" : ""}>
                  {p.practice.name}
                  {!w && <span className="text-sm font-normal text-mute"> - {label[p.status]}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <Caption model={THEORY.overconfidence.name}>{THEORY.overconfidence.def}</Caption>
    </section>
  );
}

function EvidencePanel({ f }: { f: Finding }) {
  const tags: Evidence[] = ["CERTAINTY", "RISK", "UNCERTAINTY"];
  return (
    <Card>
      <H2 tag="c">What the ratings were based on</H2>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="num w-full table-fixed text-left">
          <thead>
            <tr className="border-b border-line text-sm text-mute">
              <th className="py-2 pr-2">Practice</th>
              {tags.map((t) => (
                <th key={t} className="w-12 px-1 py-2 text-center sm:w-24" title={EVIDENCE[t].question}>
                  <span className="sm:hidden">{EVIDENCE[t].name.charAt(0)}</span>
                  <span className="hidden sm:inline">{EVIDENCE[t].name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {f.analysis.stats.map((x) => (
              <tr key={x.practice.id} className={`border-b border-line last:border-0 ${x.uncertainFlag ? "text-accent" : ""}`}>
                <td className="py-2 pr-2 font-semibold leading-snug">
                  {x.practice.name}
                  {x.uncertainFlag && <span className="block text-xs font-bold uppercase">Mostly assumed ({Math.round(x.uncertainPct)}%)</span>}
                </td>
                {tags.map((t) => (
                  <td key={t} className="px-1 py-2 text-center text-lg">
                    {x.evidence[t]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="mt-3 space-y-0.5 text-sm text-mute">
        {tags.map((t) => (
          <li key={t}>
            <b className="text-ink">
              <span className="sm:hidden">{EVIDENCE[t].name.charAt(0)} = </span>
              {EVIDENCE[t].name}:
            </b>{" "}
            {EVIDENCE[t].question}
          </li>
        ))}
      </ul>
      <Caption model={THEORY.uncertainty.name}>{THEORY.uncertainty.def}</Caption>
    </Card>
  );
}

function FindingCard({ s, f, update }: { s: QuorumState; f: Finding; update: Props["update"] }) {
  const ownerRef = useRef<HTMLSelectElement>(null);
  const [ownerError, setOwnerError] = useState(false);
  const writeRecord = () => {
    if (!hasOwner(s)) {
      // Keep every edit; just send the user to the missing field.
      setOwnerError(true);
      ownerRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      ownerRef.current?.focus({ preventScroll: true });
      return;
    }
    update({ step: 5 });
  };
  const action = s.nextAction || f.next.action;
  const review = s.revisitTrigger || f.next.review;
  const reviewOk = /\d/.test(review);
  const isR0 = f.rule === "R0";
  return (
    <section className="rounded-xl border-2 border-accent bg-panel p-4 sm:p-6">
      <p className="mb-2 text-sm font-bold uppercase tracking-wider text-accent">
        {!isR0 && "d - "}
        {f.title}
      </p>
      <p className="text-3xl font-extrabold leading-tight sm:text-4xl">{f.headline}</p>
      <p className="mt-3 text-lg text-mute">{f.reason}</p>

      {f.missing.length > 0 && (
        <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
          {f.missing.map((m, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-2 px-3 py-2">
              <span>{m.what}</span>
              <span className="font-semibold text-accent">{m.whose}</span>
            </li>
          ))}
        </ul>
      )}
      {f.details.length > 0 && (
        <ul className="mt-4 space-y-2">
          {f.details.map((x, i) => (
            <li key={i} className="rounded-lg bg-panel2 px-3 py-2">
              {x}
            </li>
          ))}
        </ul>
      )}
      {f.theory && f.rule !== "R3" && <Caption model={THEORY[f.theory].name}>{THEORY[f.theory].def}</Caption>}

      {!isR0 && (
        <div className="mt-5 rounded-lg border-2 border-line p-4">
          <p className="text-sm font-bold uppercase tracking-wider text-accent">{f.rule === "R3" ? "Next step: the experiment" : "Next step: a pilot"}</p>
          <label htmlFor="action" className="mt-2 block text-sm font-semibold text-mute">
            Action (edit it to fit your team)
          </label>
          <textarea id="action" rows={3} className={`${inputCls} mt-1 text-lg`} value={action} onChange={(e) => update({ nextAction: e.target.value })} />
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-mute">Owner (required)</span>
              <select
                id="owner"
                ref={ownerRef}
                aria-invalid={ownerError}
                aria-describedby={ownerError ? "owner-error" : undefined}
                className={`${inputCls} ${ownerError ? "border-2 border-accent" : ""}`}
                value={s.nextOwnerId ?? ""}
                onChange={(e) => {
                  update({ nextOwnerId: e.target.value || undefined });
                  if (e.target.value) setOwnerError(false);
                }}
              >
                <option value="">Choose an owner</option>
                {s.people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({names(s)[p.side]})
                  </option>
                ))}
              </select>
              {ownerError && (
                <span id="owner-error" role="alert" className="mt-1 block text-sm font-bold text-accent">
                  {OWNER_REQUIRED}
                </span>
              )}
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-semibold text-mute">Review date or trigger</span>
              <input className={inputCls} value={review} onChange={(e) => update({ revisitTrigger: e.target.value })} />
            </label>
          </div>
          {!reviewOk && <p className="mt-1 text-sm text-accent">Add a number or a date, so everyone can tell when to review.</p>}
          {(s.nextAction || s.revisitTrigger) && (
            <Button variant="ghost" className="mt-1 px-0 text-sm" onClick={() => update({ nextAction: "", revisitTrigger: "" })}>
              Reset to the suggested step
            </Button>
          )}
          <p className="mt-2 text-sm text-dim">{NEXT_STEP_CAPTION}</p>
          <Caption model={THEORY.escalation.name}>
            {THEORY.escalation.def} {REVISIT_CAPTION}
          </Caption>
        </div>
      )}

      <div className="mt-4 rounded-lg border border-line p-4">
        <p className="text-sm font-bold uppercase tracking-wider text-accent">Do not integrate yet</p>
        <p className="mt-1 text-xl font-bold">{f.doNotIntegrate}</p>
      </div>

      <details className="mt-4 rounded-lg bg-panel2 p-3 text-sm">
        <summary className="cursor-pointer font-semibold text-mute">Why this result?</summary>
        <p className="mb-2 mt-3 text-mute">Rules are checked in order. The first match wins.</p>
        <ol className="space-y-1">
          {f.trace.map((t) => (
            <li key={t.code} className={t.matched ? "font-semibold text-ink" : "text-mute"}>
              {t.matched ? "MATCH" : "no"} - {t.code} {RULES[t.code].name}: {t.because}
            </li>
          ))}
        </ol>
        <ul className="mt-3 space-y-0.5 text-dim">
          {Object.values(THRESHOLD_LABELS).map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
        <p className="mt-2 text-dim">{CLASH_FORMULA}</p>
        <p className="mt-2 text-dim">{ENGINE_ORDER_NOTE}</p>
        <p className="mt-2 text-dim">Ties: practices with the same share share the same rank, for the clash map and for the prediction check.</p>
      </details>

      {!isR0 && (
        <div className="mt-5 flex justify-end">
          <Button onClick={writeRecord}>Write the record</Button>
        </div>
      )}
    </section>
  );
}
