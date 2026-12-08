"use client";

import { useState } from "react";
import type { Decision } from "@/lib/decision";
import { cellOf } from "@/lib/scoring";
import {
  CLEAR_MARGIN,
  CONCENTRATION,
  CONDITIONS,
  DA_DEFINITION,
  DA_MIN_CHARS,
  DA_MODEL,
  DISAGREEMENT_CAVEAT,
  DISAGREEMENT_MODEL,
  DIVERGING_CAPTION,
  ESCALATION_CAPTION,
  ESCALATION_DEFINITION,
  EV_DEFINITION,
  EV_MODEL,
  EV_NOT_APPLICABLE,
  EV_REFUSAL,
  EV_REFUSAL_EXPLAIN,
  MATERIAL_WEIGHT,
  MATRIX_DEFINITION,
  MATRIX_MODEL,
  RULES,
  THRESHOLD_LABELS,
  TIE_BAND,
} from "@/lib/theory";
import type { QuorumState } from "@/lib/types";
import { DisagreementBars, DivergingBars } from "./charts";
import { Button, Caption, Card, Chip, H2, inputCls } from "./ui";

type Props = {
  s: QuorumState;
  d: Decision;
  update: (p: Partial<QuorumState>) => void;
  onSample: (variant: "R1" | "R4", condition: "RISK" | "UNCERTAINTY") => void;
};

const eur = (n: number) => new Intl.NumberFormat("en-GB", { maximumFractionDigits: 0 }).format(n);

export default function Screen4({ s, d, update, onSample }: Props) {
  const a = d.analysis;
  return (
    <div className="space-y-6">
      {s.sample && <DemoBar s={s} onSample={onSample} />}
      <Matrix s={s} d={d} />
      <EVPanel s={s} d={d} />
      <Disagreement s={s} d={d} />
      <DevilsAdvocate s={s} update={update} leader={a.ranked[0]?.name} />
      <DecisionCard s={s} d={d} update={update} />
    </div>
  );
}

function DemoBar({ s, onSample }: { s: QuorumState; onSample: Props["onSample"] }) {
  const v = s.sample!.variant;
  const c = s.condition === "UNCERTAINTY" ? "UNCERTAINTY" : "RISK";
  const seg = (active: boolean) =>
    `min-h-11 flex-1 rounded-md px-3 text-sm font-semibold ${active ? "bg-accent text-accentink" : "text-mute hover:text-ink"}`;
  return (
    <div className="rounded-xl border border-dashed border-line p-3 sm:p-4">
      <p className="mb-2 text-sm font-semibold text-mute">Sample decision - demo switches</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="flex gap-1 rounded-lg bg-panel p-1">
          <button className={seg(v === "R1")} onClick={() => onSample("R1", c)}>
            Team split (R1)
          </button>
          <button className={seg(v === "R4")} onClick={() => onSample("R4", c)}>
            Team agrees (R4)
          </button>
        </div>
        <div className="flex gap-1 rounded-lg bg-panel p-1">
          <button className={seg(c === "RISK")} onClick={() => onSample(v, "RISK")}>
            Risk
          </button>
          <button className={seg(c === "UNCERTAINTY")} onClick={() => onSample(v, "UNCERTAINTY")}>
            Uncertainty
          </button>
        </div>
      </div>
    </div>
  );
}

function Matrix({ s, d }: { s: QuorumState; d: Decision }) {
  const a = d.analysis;
  return (
    <Card>
      <H2 tag="a">Decision matrix</H2>
      {!d.rankingMeaningful && d.rule !== "R0" && (
        <p className="mb-3 rounded-lg bg-panel2 px-3 py-2 text-sm font-semibold text-accent">
          {RULES[d.rule].code}: the ranking below is not yet meaningful. Read the decision card.
        </p>
      )}
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="num w-full min-w-[520px] border-collapse text-left">
          <thead>
            <tr className="border-b border-line text-sm text-mute">
              <th className="py-2 pr-3 font-semibold">Option</th>
              {s.criteria.map((c) => (
                <th key={c.id} className="px-2 py-2 font-semibold">
                  {c.name}
                  <span className="block text-xs font-normal text-dim">{c.weight}%</span>
                </th>
              ))}
              <th className="py-2 pl-2 font-bold text-ink">Weighted</th>
            </tr>
          </thead>
          <tbody>
            {a.totals.map((t) => (
              <tr key={t.optionId} className="border-b border-line last:border-0">
                <td className="py-3 pr-3 font-semibold">{t.name}</td>
                {s.criteria.map((c) => {
                  const cell = cellOf(a.cells, t.optionId, c.id);
                  return (
                    <td key={c.id} className="px-2 py-3 text-lg">
                      {cell.mean === null || cell.missing.length ? (
                        <span className="text-sm text-dim">not scored</span>
                      ) : (
                        cell.mean.toFixed(1)
                      )}
                    </td>
                  );
                })}
                <td className="py-3 pl-2 text-xl font-extrabold">
                  {t.total === null ? <span className="text-sm font-normal text-dim">not scored</span> : t.total.toFixed(2)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-5">
        <DivergingBars totals={a.totals} teamMean={a.teamMean} />
      </div>
      <Caption model={MATRIX_MODEL}>
        {MATRIX_DEFINITION} {DIVERGING_CAPTION}
      </Caption>
    </Card>
  );
}

function EVPanel({ s, d }: { s: QuorumState; d: Decision }) {
  const rows = d.analysis.ev;
  if (s.condition === "UNCERTAINTY")
    return (
      <section className="rounded-xl border-2 border-accent bg-panel p-4 sm:p-6">
        <H2 tag="b">{EV_MODEL}</H2>
        <p className="text-2xl font-extrabold leading-tight text-accent sm:text-3xl">{EV_REFUSAL}</p>
        <p className="mt-3 text-mute">{EV_REFUSAL_EXPLAIN}</p>
        <Caption model={CONDITIONS.UNCERTAINTY.name}>{CONDITIONS.UNCERTAINTY.definition}</Caption>
      </section>
    );
  if (s.condition === "CERTAINTY")
    return (
      <Card>
        <H2 tag="b">{EV_MODEL}</H2>
        <p className="text-xl font-bold">{EV_NOT_APPLICABLE}</p>
        <Caption model={CONDITIONS.CERTAINTY.name}>{CONDITIONS.CERTAINTY.definition}</Caption>
      </Card>
    );
  return (
    <Card>
      <H2 tag="b">{EV_MODEL}</H2>
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <table className="num w-full min-w-[440px] text-left">
          <thead>
            <tr className="border-b border-line text-sm text-mute">
              <th className="py-2 pr-2">Option</th>
              <th className="px-2 py-2">Probability</th>
              <th className="px-2 py-2" />
              <th className="px-2 py-2">Payoff</th>
              <th className="py-2 pl-2 text-ink">EV</th>
            </tr>
          </thead>
          <tbody>
            {rows?.map((r) => (
              <tr key={r.optionId} className="border-b border-line last:border-0">
                <td className="py-3 pr-2 font-semibold">{r.name}</td>
                {r.ev === null ? (
                  <td colSpan={4} className="px-2 py-3 text-sm text-dim">
                    not scored - missing from {r.missing.join(", ")}
                  </td>
                ) : (
                  <>
                    <td className="px-2 py-3">{(r.probability as number).toFixed(1)}%</td>
                    <td className="px-2 py-3 text-mute">x</td>
                    <td className="px-2 py-3">{eur(r.payoff as number)}</td>
                    <td className="py-3 pl-2 text-lg font-extrabold">= {eur(r.ev)}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 font-semibold">{d.rule === "R0" ? "Matrix and EV are compared once every input is in." : matrixVsEv(d)}</p>
      <Caption model={EV_MODEL}>{EV_DEFINITION} Probability and payoff are the team means of each member&apos;s estimate.</Caption>
    </Card>
  );
}

function matrixVsEv(d: Decision) {
  const leader = d.analysis.ranked[0];
  const ev = d.analysis.ev?.filter((r) => r.ev !== null) ?? [];
  if (!leader || ev.length < (d.analysis.ev?.length ?? 0)) return "Not compared - some estimates are missing.";
  const evLeader = [...ev].sort((a, b) => (b.ev as number) - (a.ev as number))[0];
  return evLeader.optionId === leader.optionId
    ? `EV agrees with the weighted matrix: both put ${leader.name} first.`
    : `EV disagrees with the weighted matrix: the matrix puts ${leader.name} first, EV puts ${evLeader.name} first.`;
}

function Disagreement({ s, d }: { s: QuorumState; d: Decision }) {
  const a = d.analysis;
  const top = a.disagreement[0];
  const p = a.furthestApart;
  const noneYet = a.totalDisagreement === 0;
  return (
    <section className="rounded-xl border-2 border-line bg-panel p-4 sm:p-6">
      <H2 tag="c">Where you actually disagree</H2>
      {noneYet ? (
        <p className="text-2xl font-bold leading-snug">
          {a.missingScores.length ? "Not enough scores to measure disagreement yet." : "You agree on every criterion."}
        </p>
      ) : (
        <p className="text-2xl font-bold leading-snug sm:text-3xl">
          You agree on {a.agreedCount} of {a.disagreement.length} criteria.{" "}
          <span className="text-accent">
            {Math.round(top.share)}% of your disagreement is about &apos;{top.name}&apos;.
          </span>
        </p>
      )}
      {!noneYet && (
        <>
          <div className="mt-5">
            <DisagreementBars rows={a.disagreement} />
          </div>
          {p && p.distance > 0 && (
            <div className="mt-4 rounded-lg bg-panel2 p-4">
              <p className="font-semibold">
                Furthest apart on &apos;{top.name}&apos;: {p.a.name} and {p.b.name}
              </p>
              <ul className="num mt-2 space-y-1 text-mute">
                {[p.a, p.b].map((m, i) => (
                  <li key={m.id}>
                    <span className="font-semibold text-ink">{m.name}:</span>{" "}
                    {(i === 0 ? p.scoresA : p.scoresB).map((x) => `${x.option} ${x.score ?? "not scored"}`).join(" / ")}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      <p className="mt-4 text-lg font-semibold">{DISAGREEMENT_CAVEAT}</p>
      <Caption model={DISAGREEMENT_MODEL}>
        Total disagreement = sum of all spreads ({a.totalDisagreement} points across {s.options.length} options x {s.criteria.length}{" "}
        criteria). {THRESHOLD_LABELS.AGREEMENT_MAX_SPREAD}.
      </Caption>
    </section>
  );
}

function DevilsAdvocate({ s, update, leader }: { s: QuorumState; update: Props["update"]; leader?: string }) {
  const da = s.members.find((m) => m.id === s.devilsAdvocateId);
  const len = s.daCase.trim().length;
  return (
    <Card>
      <H2 tag="d">{DA_MODEL}</H2>
      {!da ? (
        <p className="text-mute">No devil&apos;s advocate assigned. Assign one on Set up.</p>
      ) : s.daSubmitted ? (
        <>
          <p className="mb-2 text-sm font-semibold text-mute">{da.name}&apos;s case against {leader ?? "the leader"} - filed</p>
          <blockquote className="whitespace-pre-wrap rounded-lg bg-panel2 p-4 text-lg">{s.daCase}</blockquote>
          <Button variant="ghost" className="mt-2 px-0" onClick={() => update({ daSubmitted: false })}>
            Edit the case
          </Button>
        </>
      ) : (
        <>
          <label htmlFor="da" className="mb-2 block text-xl font-bold">
            {da.name}, write the strongest case against {leader ?? "the current leader"}.
          </label>
          <textarea
            id="da"
            rows={5}
            className={inputCls}
            value={s.daCase}
            onChange={(e) => update({ daCase: e.target.value })}
            placeholder="Argue it as if you believed it. What would make this the wrong choice?"
          />
          <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
            <span className={`num text-sm ${len >= DA_MIN_CHARS ? "text-mute" : "text-accent"}`}>
              {len} / {THRESHOLD_LABELS.DA_MIN_CHARS}
            </span>
            <Button disabled={len < DA_MIN_CHARS} onClick={() => update({ daSubmitted: true })}>
              File the case
            </Button>
          </div>
        </>
      )}
      <Caption>{DA_DEFINITION}</Caption>
    </Card>
  );
}

function DecisionCard({ s, d, update }: { s: QuorumState; d: Decision; update: Props["update"] }) {
  const [showWhy, setShowWhy] = useState(true);
  const locked = !s.daSubmitted;
  const da = s.members.find((m) => m.id === s.devilsAdvocateId);
  const trigger = s.escalationTrigger || d.escalationDefault;
  const triggerOk = /\d/.test(trigger);
  return (
    <section className="relative overflow-hidden rounded-xl border-2 border-accent bg-panel">
      <div className={`p-4 sm:p-6 ${locked ? "pointer-events-none select-none blur-md" : ""}`} aria-hidden={locked}>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-base font-semibold text-accent">e</span>
          <Chip>
            {d.rule} - {d.ruleName}
          </Chip>
        </div>
        <p className="text-3xl font-extrabold leading-tight sm:text-4xl">{d.headline}</p>
        <p className="mt-3 text-lg text-mute">{d.reason}</p>

        {d.missing.length > 0 && (
          <ul className="mt-4 divide-y divide-line rounded-lg border border-line">
            {d.missing.map((m, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2 px-3 py-2">
                <span>{m.what}</span>
                <span className="font-semibold text-accent">{m.whose}</span>
              </li>
            ))}
          </ul>
        )}
        {d.details.length > 0 && (
          <ul className="mt-4 space-y-2">
            {d.details.map((x, i) => (
              <li key={i} className="rounded-lg bg-panel2 px-3 py-2">
                {x}
              </li>
            ))}
          </ul>
        )}

        <div className="mt-5 rounded-lg border border-line p-4">
          <p className="text-sm font-bold uppercase tracking-wider text-accent">Do not yet</p>
          <p className="mt-1 text-xl font-bold">{d.doNotYet}</p>
        </div>

        <div className="mt-4 rounded-lg border border-line p-4">
          <label htmlFor="trigger" className="text-sm font-bold uppercase tracking-wider text-accent">
            Escalation trigger
          </label>
          <input
            id="trigger"
            className={`${inputCls} mt-2 text-lg`}
            value={trigger}
            onChange={(e) => update({ escalationTrigger: e.target.value })}
          />
          {!triggerOk && <p className="mt-1 text-sm text-accent">Add a number or a date, so everyone can tell when it fires.</p>}
          <Caption>
            {ESCALATION_DEFINITION} {ESCALATION_CAPTION}
          </Caption>
        </div>

        <div className="mt-4">
          <button className="text-sm font-semibold text-mute underline" onClick={() => setShowWhy(!showWhy)}>
            {showWhy ? "Hide" : "Show"} why you got this result
          </button>
          {showWhy && (
            <div className="mt-2 rounded-lg bg-panel2 p-3 text-sm">
              <p className="mb-2 text-mute">Rules are checked in order. The first match wins.</p>
              <ol className="space-y-1">
                {d.trace.map((t) => (
                  <li key={t.code} className={t.matched ? "font-semibold text-ink" : "text-mute"}>
                    {t.matched ? "MATCH" : "no"} - {t.code} {RULES[t.code].name}: {t.because}
                  </li>
                ))}
              </ol>
              <ul className="mt-3 space-y-0.5 text-dim">
                <li>{THRESHOLD_LABELS.CONCENTRATION}</li>
                <li>{THRESHOLD_LABELS.MATERIAL_WEIGHT}</li>
                <li>{THRESHOLD_LABELS.TIE_BAND}</li>
                <li>{THRESHOLD_LABELS.CLEAR_MARGIN}</li>
                <li>{THRESHOLD_LABELS.MIN_MEMBERS}</li>
                <li>{THRESHOLD_LABELS.MIN_CRITERIA}</li>
              </ul>
              <p className="mt-2 text-dim">
                A lead between {TIE_BAND}% and {CLEAR_MARGIN}% is real but not clear, so it is handled as R3. Disagreement that is
                concentrated ({CONCENTRATION}%+) on a material criterion ({MATERIAL_WEIGHT}%+) is always settled first.
              </p>
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <Button onClick={() => update({ step: 5 })}>Write the decision record</Button>
        </div>
      </div>
      {locked && (
        <div className="absolute inset-0 flex items-center justify-center bg-bg/60 p-6 text-center">
          <div>
            <p className="text-2xl font-extrabold">Decision locked</p>
            <p className="mt-2 text-mute">
              Opens when {da ? da.name : "the devil's advocate"} files the case above ({DA_MIN_CHARS}+ characters).
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
