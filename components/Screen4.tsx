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
import type { Evidence, QuorumState } from "@/lib/types";
import { ClashBars, GapDumbbell, ScaleDumbbell } from "./charts";
import { Num, Reveal } from "./motion";
import { Button, Caption, Card, H2, inputCls, Marker } from "./ui";

type Props = { s: QuorumState; f: Finding; update: (p: Partial<QuorumState>) => void };

export default function Screen4({ s, f, update }: Props) {
  if (f.rule === "R0") return <MissingCard f={f} />;
  return (
    <div className="space-y-8">
      {/* The reveal and the next step, side by side on desktop, stacked on mobile */}
      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-start">
        <Reveal>{f.rule === "R3" ? <ExperimentPanel f={f} /> : <TheReveal f={f} />}</Reveal>
        <Reveal delay={0.08}>
          <NextStepCard s={s} f={f} update={update} />
        </Reveal>
      </div>
      <Reveal>
        <Predictions s={s} f={f} />
      </Reveal>
      {f.rule !== "R3" && (
        <Reveal>
          <Inspect s={s} f={f} />
        </Reveal>
      )}
      <Reveal>
        <EvidencePanel f={f} />
      </Reveal>
      <Reveal>
        <FindingDetail f={f} />
      </Reveal>
    </div>
  );
}

function Kicker({ text }: { text: string }) {
  const [left, right] = text.split(" · ");
  return (
    <p className="kicker leading-relaxed">
      <span className="text-mute">{left}</span>
      {right && (
        <>
          <span className="mx-2 text-dim">·</span>
          <span className="font-bold text-accent">{right}</span>
        </>
      )}
    </p>
  );
}

function TheReveal({ f }: { f: Finding }) {
  const c = f.clash;
  const top = f.analysis.top;
  return (
    <section className="border-t-4 border-ink bg-panel p-4 sm:p-6">
      <Kicker text={f.kicker} />
      <h2 className="display mt-3 text-[34px] sm:text-[44px]">{c?.headline ?? "The two companies scored every practice the same."}</h2>
      {c?.sides && top && (
        <>
          <div className="mt-6 grid grid-cols-2 gap-4">
            {c.sides.map((x) => (
              <div key={x.side} className={`border-t-2 pt-3 ${x.side === "A" ? "border-markA" : "border-markB"}`}>
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Marker side={x.side} />
                  {x.company}
                </p>
                <p className={`mt-1 text-6xl leading-none sm:text-7xl ${x.side === "B" ? "text-accent" : ""}`}>
                  <Num value={x.mean} decimals={1} />
                </p>
                <p className="mt-2 text-[15px] leading-snug text-mute">{x.lean}</p>
              </div>
            ))}
          </div>
          <div className="mt-5">
            <ScaleDumbbell stat={top} hot big />
          </div>
        </>
      )}
      {c && !c.sides && (
        <ol className="mt-5 space-y-1">
          {f.analysis.ranked.slice(0, 3).map((x) => (
            <li key={x.practice.id} className="flex justify-between gap-3 border-b border-line py-2">
              <span>{x.practice.name}</span>
              <span className="stat text-mute">{Math.round(x.share as number)}%</span>
            </li>
          ))}
        </ol>
      )}
      {c && (
        <div className="mt-5 space-y-1 border-t border-line pt-4 text-[15px]">
          <p className="num">{c.shareLine}</p>
          <p className="text-mute">{c.evidencePhrase}</p>
        </div>
      )}
      <p className="mt-4 text-sm font-semibold">{CLASH_CAVEAT}</p>
    </section>
  );
}

/** R3: the ranking is replaced by the experiment. */
function ExperimentPanel({ f }: { f: Finding }) {
  const e = f.experiment!;
  return (
    <section className="border-t-4 border-dashed border-accent bg-panel p-4 sm:p-6">
      <Kicker text={f.kicker} />
      <p className="kicker mt-4 text-accent">Ranking withheld</p>
      <h2 className="display mt-1 text-[34px] sm:text-[44px]">{f.headline}</h2>
      <p className="mt-3 text-lg text-mute">{f.reason}</p>
      <dl className="mt-5 divide-y divide-line border-y border-line">
        {(
          [
            ["Hypothesis", e.hypothesis],
            ["Test", e.test],
            ["Success condition", e.success],
            ["When", e.by],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr]">
            <dt className="kicker pt-1 text-dim">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <Caption model={THEORY.experiments.name}>{THEORY.experiments.def}</Caption>
      <Caption model={THEORY.uncertainty.name}>{THEORY.uncertainty.def}</Caption>
    </section>
  );
}

function NextStepCard({ s, f, update }: Props) {
  const ownerRef = useRef<HTMLSelectElement>(null);
  const [ownerError, setOwnerError] = useState(false);
  const action = s.nextAction || f.next.action;
  const review = s.revisitTrigger || f.next.review;
  const reviewOk = /\d/.test(review);
  const writeRecord = () => {
    if (!hasOwner(s)) {
      setOwnerError(true); // keep every edit; send the user to the missing field
      ownerRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      ownerRef.current?.focus({ preventScroll: true });
      return;
    }
    update({ step: 5 });
  };
  return (
    <section className="border-2 border-accent bg-white p-4 sm:p-6">
      <p className="kicker text-accent">{f.rule === "R3" ? "Next step - the experiment" : "Next step - a pilot"}</p>
      <h3 className="display mt-2 text-[28px] sm:text-[32px]">{f.next.title}</h3>
      <label htmlFor="action" className="kicker mt-4 block text-dim">
        Action (edit it to fit your team)
      </label>
      <textarea id="action" rows={4} className={`${inputCls} mt-1`} value={action} onChange={(e) => update({ nextAction: e.target.value })} />
      <label className="mt-3 block">
        <span className="kicker mb-1 block text-dim">Owner (required)</span>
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
      <label className="mt-3 block">
        <span className="kicker mb-1 block text-dim">Review date or trigger</span>
        <textarea id="review" rows={2} className={inputCls} value={review} onChange={(e) => update({ revisitTrigger: e.target.value })} />
      </label>
      {!reviewOk && <p className="mt-1 text-sm text-accent">Add a number or a date, so everyone can tell when to review.</p>}
      {(s.nextAction || s.revisitTrigger) && (
        <Button variant="ghost" className="mt-1 min-h-0 px-0 py-1 text-sm" onClick={() => update({ nextAction: "", revisitTrigger: "" })}>
          Reset to the suggested step
        </Button>
      )}
      <div className="mt-4 border-t border-line pt-3">
        <p className="kicker text-dim">Do not integrate yet</p>
        <p className="mt-1 font-semibold">{f.doNotIntegrate}</p>
      </div>
      <Button className="mt-5 w-full" onClick={writeRecord}>
        Write the record
      </Button>
      <p className="mt-3 text-sm text-dim">{NEXT_STEP_CAPTION}</p>
      <Caption model={THEORY.escalation.name}>
        {THEORY.escalation.def} {REVISIT_CAPTION}
      </Caption>
    </section>
  );
}

function Predictions({ s, f }: { s: QuorumState; f: Finding }) {
  const a = f.analysis;
  const w = f.verdict.withheld;
  const label = { first: "ranked first", topTwo: "in the top two", outside: "not in the top two" } as const;
  return (
    <Card>
      <H2 tag="b">Leaders predicted. Here is the evidence.</H2>
      <p className={`display text-[26px] sm:text-[30px] ${w ? "text-mute" : ""}`}>{f.verdict.text}</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        {a.leaders.map((l) => (
          <div key={l.leader.id} className="border-t border-ink pt-3">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <p className="text-lg font-semibold">
                {l.leader.name} <span className="text-sm font-normal text-mute">({names(s)[l.leader.side]})</span>
              </p>
              <p className="stat whitespace-nowrap text-sm text-mute">
                confidence <span className="text-xl text-ink">{l.confidence ?? "-"}</span>/5
              </p>
            </div>
            {!w && (
              <div className="stat mt-2 grid grid-cols-2 gap-2 text-sm">
                <p className="border border-line px-2 py-1">
                  Largest gap: <b className={l.namedTop ? "text-accent" : ""}>{l.namedTop ? "yes" : "no"}</b>
                </p>
                <p className="border border-line px-2 py-1">
                  Top two: <b>{l.inTopTwo} of 2</b>
                </p>
              </div>
            )}
            <ul className="mt-2 space-y-1">
              {l.picks.map((p) => (
                <li key={p.practice.id} className={!w && p.status !== "outside" ? "font-semibold" : "text-mute"}>
                  {p.practice.name}
                  {!w && <span className={`text-sm font-normal ${p.status !== "outside" ? "text-accent" : "text-dim"}`}> - {label[p.status]}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <Caption model={THEORY.overconfidence.name}>{THEORY.overconfidence.def}</Caption>
    </Card>
  );
}

function Inspect({ s, f }: { s: QuorumState; f: Finding }) {
  const a = f.analysis;
  const hot = f.rule === "R2" ? undefined : a.top?.practice.id;
  const n = names(s);
  return (
    <Card>
      <H2 tag="c">Inspect the result</H2>
      <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-mute">
        <span className="flex items-center gap-2">
          <Marker side="A" /> {n.A}
        </span>
        <span className="flex items-center gap-2">
          <Marker side="B" /> {n.B}
        </span>
        <span>The longer the line, the bigger the difference.</span>
      </p>
      <div className="mt-3 grid gap-8 lg:grid-cols-2">
        <div>
          <p className="kicker mb-1 text-dim">Where each company sits, practice by practice</p>
          <GapDumbbell rows={a.ranked} highlightId={hot} />
        </div>
        <div>
          <p className="kicker mb-3 text-dim">Share of the weighted gap (difference x importance)</p>
          <ClashBars rows={a.ranked} highlightId={hot} />
        </div>
      </div>
    </Card>
  );
}

function EvidencePanel({ f }: { f: Finding }) {
  const tags: Evidence[] = ["CERTAINTY", "RISK", "UNCERTAINTY"];
  return (
    <Card>
      <H2 tag="d">What the ratings were based on</H2>
      <table className="num w-full table-fixed text-left">
        <thead>
          <tr className="kicker border-b border-ink text-dim">
            <th className="py-2 pr-2 font-normal">Practice</th>
            {tags.map((t) => (
              <th key={t} className="w-12 px-1 py-2 text-center font-normal sm:w-28" title={EVIDENCE[t].question}>
                <span className="sm:hidden">{EVIDENCE[t].name.charAt(0)}</span>
                <span className="hidden sm:inline">{EVIDENCE[t].name}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {f.analysis.stats.map((x) => (
            <tr key={x.practice.id} className={`border-b border-line last:border-0 ${x.uncertainFlag ? "text-accent" : ""}`}>
              <td className="py-2 pr-2 leading-snug">
                {x.practice.name}
                {x.uncertainFlag && <span className="kicker block">Mostly assumed ({Math.round(x.uncertainPct)}%)</span>}
              </td>
              {tags.map((t) => (
                <td key={t} className="stat px-1 py-2 text-center text-lg">
                  {x.evidence[t]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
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

function FindingDetail({ f }: { f: Finding }) {
  return (
    <Card>
      <H2 tag="e">The finding in full</H2>
      <p className="kicker text-accent">{f.title}</p>
      <p className="display mt-1 text-[26px]">{f.headline}</p>
      <p className="mt-2 text-mute">{f.reason}</p>
      {f.details.length > 0 && (
        <ul className="mt-3 space-y-1">
          {f.details.map((x, i) => (
            <li key={i} className="border-l-2 border-line pl-3">
              {x}
            </li>
          ))}
        </ul>
      )}
      {f.theory && f.rule !== "R3" && <Caption model={THEORY[f.theory].name}>{THEORY[f.theory].def}</Caption>}
      <WhyThis f={f} />
    </Card>
  );
}

function WhyThis({ f }: { f: Finding }) {
  return (
    <details className="mt-5 border-t border-line pt-3 text-sm">
      <summary className="kicker cursor-pointer text-mute">Why this result?</summary>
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
  );
}

function MissingCard({ f }: { f: Finding }) {
  return (
    <section className="border-2 border-accent bg-white p-4 sm:p-6">
      <p className="kicker text-accent">{f.title}</p>
      <h2 className="display mt-2 text-[34px]">{f.headline}</h2>
      <p className="mt-3 text-lg text-mute">{f.reason}</p>
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {f.missing.map((m, i) => (
          <li key={i} className="flex flex-wrap justify-between gap-2 py-2">
            <span>{m.what}</span>
            <span className="font-semibold text-accent">{m.whose}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 border-t border-line pt-3">
        <p className="kicker text-dim">Do not integrate yet</p>
        <p className="mt-1 font-semibold">{f.doNotIntegrate}</p>
      </div>
      <WhyThis f={f} />
    </section>
  );
}
