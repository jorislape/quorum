"use client";

import { useState } from "react";
import { memberHasScoredAll } from "@/lib/scoring";
import {
  CONDITIONS,
  GROUPTHINK_DEFINITION,
  HIDDEN_SCORING_CAPTION,
  PROBABILITY_DISABLED_REASON,
  SCORE_MAX,
  SCORE_MIN,
} from "@/lib/theory";
import type { QuorumState } from "@/lib/types";
import { Button, Caption, Card, H2, inputCls } from "./ui";

type Props = { s: QuorumState; update: (p: Partial<QuorumState>) => void };

const SCALE = Array.from({ length: SCORE_MAX - SCORE_MIN + 1 }, (_, i) => SCORE_MIN + i);

export default function Screen3({ s, update }: Props) {
  const pending = s.members.filter((m) => !s.submitted.includes(m.id));
  const [current, setCurrent] = useState<string | null>(null);
  const [handover, setHandover] = useState(true);
  const active = s.members.find((m) => m.id === current && !s.submitted.includes(m.id)) ?? pending[0];
  const submittedNames = s.members.filter((m) => s.submitted.includes(m.id)).map((m) => m.name);
  const allIn = pending.length === 0;

  const setScore = (o: string, c: string, v: number) => {
    const mine = s.scores[active.id] ?? {};
    update({ scores: { ...s.scores, [active.id]: { ...mine, [o]: { ...(mine[o] ?? {}), [c]: v } } } });
  };
  const setRisk = (o: string, key: "probability" | "payoff", raw: string) => {
    const mine = s.risk[active.id] ?? {};
    const n = raw === "" ? undefined : Number(raw);
    const val = n === undefined || !Number.isFinite(n) ? undefined : key === "probability" ? Math.min(100, Math.max(0, n)) : n;
    update({ risk: { ...s.risk, [active.id]: { ...mine, [o]: { ...(mine[o] ?? {}), [key]: val } } } });
  };

  const status = (
    <div className="rounded-xl border border-line bg-panel p-4">
      <p className="num text-xl font-extrabold">
        {s.submitted.length} of {s.members.length} submitted
      </p>
      <p className="text-mute">{submittedNames.length ? `Submitted: ${submittedNames.join(", ")}` : "Nobody has submitted yet."}</p>
      {!allIn && <p className="text-mute">Waiting for: {pending.map((m) => m.name).join(", ")}</p>}
    </div>
  );

  const reveal = (
    <div className="flex flex-col items-end gap-2">
      <Button disabled={!allIn} onClick={() => update({ revealed: true, step: 4 })}>
        Reveal the read
      </Button>
      {!allIn && <p className="text-sm text-mute">Disabled until {pending.map((m) => m.name).join(", ")} submit.</p>}
    </div>
  );

  const captions = (
    <Card>
      <Caption>{GROUPTHINK_DEFINITION}</Caption>
      <Caption>{HIDDEN_SCORING_CAPTION}</Caption>
    </Card>
  );

  if (allIn)
    return (
      <div className="space-y-6">
        {status}
        <Card>
          <p className="text-2xl font-extrabold">Everyone has scored. Nobody has seen anyone else&apos;s scores.</p>
        </Card>
        {reveal}
        {captions}
      </div>
    );

  if (handover)
    return (
      <div className="space-y-6">
        {status}
        <Card className="text-center">
          <p className="text-mute">Pass the screen to</p>
          <p className="mt-1 text-4xl font-extrabold">{active.name}</p>
          <p className="text-mute">{active.country}</p>
          <Button className="mt-5" onClick={() => setHandover(false)}>
            I am {active.name} - start scoring
          </Button>
          {pending.length > 1 && (
            <div className="mt-5">
              <p className="mb-2 text-sm text-mute">Or someone else goes first:</p>
              <div className="flex flex-wrap justify-center gap-2">
                {pending
                  .filter((m) => m.id !== active.id)
                  .map((m) => (
                    <Button key={m.id} variant="outline" onClick={() => setCurrent(m.id)}>
                      {m.name}
                    </Button>
                  ))}
              </div>
            </div>
          )}
        </Card>
        {reveal}
        {captions}
      </div>
    );

  const done = memberHasScoredAll(s, active.id, s.condition);
  const mine = s.scores[active.id] ?? {};

  return (
    <div className="space-y-6">
      <div className="sticky top-[60px] z-10 rounded-xl border-2 border-accent bg-bg/95 p-4 backdrop-blur">
        <p className="text-sm font-semibold text-mute">Scoring as:</p>
        <p className="text-3xl font-extrabold sm:text-4xl">
          {active.name} ({active.country})
        </p>
      </div>

      {s.options.map((o) => (
        <Card key={o.id}>
          <H2>{o.name}</H2>
          <p className="-mt-2 mb-4 text-mute">{o.description}</p>
          <div className="space-y-4">
            {s.criteria.map((c) => (
              <div key={c.id}>
                <p className="mb-1 font-semibold">
                  {c.name} <span className="text-sm font-normal text-dim">{c.weight}%</span>
                </p>
                <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={`${o.name} on ${c.name}`}>
                  {SCALE.map((v) => {
                    const on = mine[o.id]?.[c.id] === v;
                    return (
                      <button
                        key={v}
                        role="radio"
                        aria-checked={on}
                        onClick={() => setScore(o.id, c.id, v)}
                        className={`num min-h-12 rounded-lg text-xl font-bold ${on ? "bg-accent text-accentink" : "border border-line bg-panel2 text-ink hover:border-mute"}`}
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {s.condition !== "CERTAINTY" && (
            <div className={`mt-5 rounded-lg border border-line p-3 ${s.condition === "UNCERTAINTY" ? "opacity-60" : ""}`}>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold text-mute">Probability of success (%)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={0}
                    max={100}
                    disabled={s.condition === "UNCERTAINTY"}
                    className={`${inputCls} num`}
                    value={s.condition === "RISK" ? (s.risk[active.id]?.[o.id]?.probability ?? "") : ""}
                    onChange={(e) => setRisk(o.id, "probability", e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-sm font-semibold text-mute">Payoff (EUR)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    disabled={s.condition === "UNCERTAINTY"}
                    className={`${inputCls} num`}
                    value={s.condition === "RISK" ? (s.risk[active.id]?.[o.id]?.payoff ?? "") : ""}
                    onChange={(e) => setRisk(o.id, "payoff", e.target.value)}
                  />
                </label>
              </div>
              {s.condition === "UNCERTAINTY" && <p className="mt-2 text-sm font-semibold text-accent">{PROBABILITY_DISABLED_REASON}</p>}
              {s.condition === "RISK" && <p className="mt-2 text-sm text-dim">{CONDITIONS.RISK.effect}</p>}
            </div>
          )}
        </Card>
      ))}

      <div className="flex flex-col items-end gap-2">
        <Button
          disabled={!done}
          onClick={() => {
            update({ submitted: [...s.submitted, active.id] });
            setCurrent(null);
            setHandover(true);
            window.scrollTo({ top: 0 });
          }}
        >
          Submit and pass to next
        </Button>
        {!done && <p className="text-sm text-mute">Score every option on every criterion{s.condition === "RISK" ? ", plus probability and payoff" : ""}.</p>}
      </div>
      {status}
      {captions}
    </div>
  );
}
