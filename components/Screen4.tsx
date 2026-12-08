"use client";

import { useState } from "react";
import { evidenceText, names, type Finding } from "@/lib/decision";
import { fmt1 } from "@/lib/scoring";
import {
  CLASH_CAVEAT,
  CLASH_FORMULA,
  ENGINE_ORDER_NOTE,
  EVIDENCE,
  REVISIT_CAPTION,
  RULES,
  T,
  THEORY,
  THRESHOLD_LABELS,
} from "@/lib/theory";
import type { Evidence, QuorumState, SampleVariant } from "@/lib/types";
import { ClashBars } from "./charts";
import { Blocked, Button, Caption, Card, Chip, H2, inputCls } from "./ui";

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
          <ClashMap s={s} f={f} />
          <Overconfidence s={s} f={f} />
          <EvidencePanel s={s} f={f} />
          <FindingCard s={s} f={f} update={update} />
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
          Evidence (R4)
        </button>
        <button className={seg(v === "R3")} onClick={() => onSample("R3")}>
          Top is assumed (R3)
        </button>
        <button className={seg(v === "R2")} onClick={() => onSample("R2")}>
          Gaps flat (R2)
        </button>
      </div>
    </div>
  );
}

function ClashMap({ s, f }: { s: QuorumState; f: Finding }) {
  const a = f.analysis;
  const n = names(s);
  const refused = f.rule === "R3";
  const rows = refused ? a.stats : a.ranked;
  const top = a.top;
  let headline = "";
  if (!top) headline = "The two companies scored every practice the same.";
  else if (refused)
    headline = `The largest gap sits on a practice ${Math.round(top.uncertainPct)}% of raters are assuming. Quorum will not rank it.`;
  else if ((top.share as number) >= T.CONCENTRATION)
    headline = `${Math.round(top.share as number)}% of your culture clash sits in one practice: ${top.practice.name.toLowerCase()}.`;
  else {
    const two = a.ranked.slice(0, 2);
    const sum = two.reduce((acc, x) => acc + (x.share as number), 0);
    headline = `${Math.round(sum)}% of your culture clash sits in two practices: ${two.map((x) => x.practice.name.toLowerCase()).join(", and ")}.`;
  }
  return (
    <Card>
      <H2 tag="a">The clash map</H2>
      <p className="text-2xl font-bold leading-snug sm:text-3xl">{headline}</p>
      <p className="mt-2 text-sm text-mute">
        A = {n.A}. B = {n.B}. Means of &quot;how it works here today&quot;, 1-5.
        {refused && " Shown in the order entered, not ranked."}
      </p>
      <div className="mt-5">
        <ClashBars rows={rows} ranked={!refused} highlightId={refused ? undefined : top?.practice.id} />
      </div>
      <p className="mt-4 text-lg font-semibold">{CLASH_CAVEAT}</p>
      <Caption>{CLASH_FORMULA}</Caption>
    </Card>
  );
}

function Overconfidence({ s, f }: { s: QuorumState; f: Finding }) {
  const a = f.analysis;
  const showHits = f.rule === "R1" || f.rule === "R4";
  const topTwo = a.ranked.slice(0, 2);
  return (
    <section className="rounded-xl border-2 border-accent bg-panel p-4 sm:p-6">
      <H2 tag="b">Leaders predicted. Here is the evidence.</H2>
      <p className="text-2xl font-extrabold leading-snug sm:text-3xl">{f.verdict}</p>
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
            <ul className="mt-2 space-y-1">
              {l.picks.map((p) => {
                const hit = showHits && a.top?.practice.id === p.id;
                return (
                  <li key={p.id} className={hit ? "font-bold text-accent" : ""}>
                    {showHits ? (hit ? "RIGHT - " : "missed - ") : "- "}
                    {p.name}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      {f.rule !== "R3" && topTwo.length > 0 && (
        <p className="num mt-4 text-mute">
          Real top two: {topTwo.map((x) => `${x.practice.name} (${Math.round(x.share as number)}%)`).join(", ")}.
        </p>
      )}
      <Caption model={THEORY.overconfidence.name}>{THEORY.overconfidence.def}</Caption>
    </section>
  );
}

function EvidencePanel({ s, f }: { s: QuorumState; f: Finding }) {
  const tags: Evidence[] = ["CERTAINTY", "RISK", "UNCERTAINTY"];
  return (
    <Card>
      <H2 tag="c">Evidence condition</H2>
      <p className="mb-3 text-mute">How many raters said they have evidence, can estimate, or are assuming.</p>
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
                  {x.uncertainFlag && <span className="block text-xs font-bold uppercase">Flag: {Math.round(x.uncertainPct)}% assuming</span>}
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
            </b> {EVIDENCE[t].question}
          </li>
        ))}
      </ul>
      <Caption model={THEORY.uncertainty.name}>
        {THEORY.uncertainty.def} {THRESHOLD_LABELS.UNCERTAIN_MAJORITY}. ({s.people.length} raters.)
      </Caption>
    </Card>
  );
}

function FindingCard({ s, f, update }: { s: QuorumState; f: Finding; update: Props["update"] }) {
  const [why, setWhy] = useState(true);
  const trigger = s.revisitTrigger || f.revisitDefault;
  const triggerOk = /\d/.test(trigger);
  const refusal = f.rule === "R3";
  const top = f.analysis.top;
  return (
    <section className={`rounded-xl border-2 bg-panel p-4 sm:p-6 ${refusal ? "border-dashed border-accent" : "border-accent"}`}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        {f.rule !== "R0" && <span className="text-base font-semibold text-accent">d</span>}
        <Chip>
          {f.rule} - {f.ruleName}
        </Chip>
      </div>
      {refusal && <p className="mb-1 text-sm font-bold uppercase tracking-wider text-accent">Refused to rank</p>}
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

      {f.experiment && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-bold uppercase tracking-wider text-accent">One cheap experiment</p>
          {(
            [
              ["Hypothesis", f.experiment.hypothesis],
              ["Test", f.experiment.test],
              ["Success condition", f.experiment.success],
              ["When", f.experiment.by],
            ] as const
          ).map(([k, v]) => (
            <div key={k} className="rounded-lg bg-panel2 px-3 py-2">
              <span className="font-bold">{k}: </span>
              {v}
            </div>
          ))}
        </div>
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

      {f.theory && (
        <Caption model={THEORY[f.theory].name}>{THEORY[f.theory].def}</Caption>
      )}
      {f.rule === "R1" && top && <p className="mt-2 text-sm text-mute">{evidenceText(top)}</p>}

      <div className="mt-5 rounded-lg border border-line p-4">
        <p className="text-sm font-bold uppercase tracking-wider text-accent">Do not integrate yet</p>
        <p className="mt-1 text-xl font-bold">{f.doNotIntegrate}</p>
      </div>

      <div className="mt-4 rounded-lg border border-line p-4">
        <label htmlFor="trigger" className="text-sm font-bold uppercase tracking-wider text-accent">
          Revisit trigger
        </label>
        <input id="trigger" className={`${inputCls} mt-2 text-lg`} value={trigger} onChange={(e) => update({ revisitTrigger: e.target.value })} />
        {!triggerOk && <p className="mt-1 text-sm text-accent">Add a number or a date, so everyone can tell when it fires.</p>}
        <Caption>
          {THEORY.escalation.name}: {THEORY.escalation.def} {REVISIT_CAPTION}
        </Caption>
      </div>

      <div className="mt-4">
        <button className="text-sm font-semibold text-mute underline" onClick={() => setWhy(!why)}>
          {why ? "Hide" : "Show"} why you got this result
        </button>
        {why && (
          <div className="mt-2 rounded-lg bg-panel2 p-3 text-sm">
            <p className="mb-2 text-mute">Rules are checked in order. The first match wins.</p>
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
            <p className="mt-2 text-dim">{ENGINE_ORDER_NOTE}</p>
          </div>
        )}
      </div>

      {f.rule !== "R0" ? (
        <div className="mt-5 flex justify-end">
          <Button onClick={() => update({ step: 5 })}>Write the record</Button>
        </div>
      ) : (
        <Blocked items={[]} />
      )}
      {top && f.rule !== "R0" && f.rule !== "R3" && (
        <p className="num mt-3 text-right text-sm text-dim">
          Top practice: {names(s).A} {fmt1(top.meanA)} {"->"} {names(s).B} {fmt1(top.meanB)}
        </p>
      )}
    </section>
  );
}
