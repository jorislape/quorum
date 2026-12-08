"use client";

import { useState } from "react";
import { names } from "@/lib/decision";
import { leaders, personComplete } from "@/lib/scoring";
import { EVIDENCE, HIDDEN_SCORING_CAPTION, IMPORTANCE_LABELS, ROLE_LABEL, THEORY } from "@/lib/theory";
import type { Evidence, QuorumState, Rating } from "@/lib/types";
import { Button, Caption, Card, H2, ScaleRow } from "./ui";

type Props = { s: QuorumState; update: (p: Partial<QuorumState>) => void };

export default function Screen3({ s, update }: Props) {
  const pending = s.people.filter((p) => !s.submitted.includes(p.id));
  const [current, setCurrent] = useState<string | null>(null);
  const [handover, setHandover] = useState(true);
  const active = pending.find((p) => p.id === current) ?? pending[0];
  const n = names(s);
  const unpredicted = leaders(s).filter((l) => !s.predictions[l.id]?.lockedAt);
  const allIn = pending.length === 0;
  const canReveal = allIn && unpredicted.length === 0;
  const who = (id: string) => s.people.find((p) => p.id === id)!;

  const status = (
    <div className="rounded-xl border border-line bg-panel p-4">
      <p className="num text-xl font-extrabold">
        {s.submitted.length} of {s.people.length} submitted
      </p>
      <p className="text-mute">{s.submitted.length ? `Submitted: ${s.submitted.map((id) => who(id).name).join(", ")}` : "Nobody has submitted yet."}</p>
      {!allIn && <p className="text-mute">Waiting for: {pending.map((p) => p.name).join(", ")}</p>}
    </div>
  );

  const missingNames = [...pending.map((p) => p.name), ...unpredicted.map((l) => `${l.name} (prediction)`)];
  const reveal = (
    <div className="flex flex-col items-end gap-2">
      <Button disabled={!canReveal} onClick={() => update({ revealed: true, step: 4 })}>
        Reveal the read
      </Button>
      {!canReveal && <p className="text-right text-sm text-mute">Disabled. Missing: {missingNames.join(", ")}.</p>}
    </div>
  );

  const captions = (
    <Card>
      <Caption model={THEORY.groupthink.name}>
        {THEORY.groupthink.def} {HIDDEN_SCORING_CAPTION}
      </Caption>
    </Card>
  );

  if (!active)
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
          <p className="text-mute">
            {n[active.side]}, {ROLE_LABEL[active.role]}
          </p>
          <Button className="mt-5" onClick={() => setHandover(false)}>
            I am {active.name} - start scoring
          </Button>
          {pending.length > 1 && (
            <div className="mt-5">
              <p className="mb-2 text-sm text-mute">Or someone else goes first:</p>
              <div className="flex flex-wrap justify-center gap-2">
                {pending
                  .filter((p) => p.id !== active.id)
                  .map((p) => (
                    <Button key={p.id} variant="outline" onClick={() => setCurrent(p.id)}>
                      {p.name}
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

  const mine = s.ratings[active.id] ?? {};
  const set = (practiceId: string, x: Partial<Rating>) =>
    update({ ratings: { ...s.ratings, [active.id]: { ...mine, [practiceId]: { ...(mine[practiceId] ?? {}), ...x } } } });
  const done = personComplete(s, active.id);
  const tags: Evidence[] = ["CERTAINTY", "RISK", "UNCERTAINTY"];

  return (
    <div className="space-y-6">
      <div className="sticky top-[60px] z-10 rounded-xl border-2 border-accent bg-bg/95 p-4 backdrop-blur">
        <p className="text-sm font-semibold text-mute">Scoring as:</p>
        <p className="text-3xl font-extrabold">
          {active.name} ({n[active.side]}, {ROLE_LABEL[active.role]})
        </p>
      </div>

      {s.practices.map((p) => {
        const r = mine[p.id] ?? {};
        return (
          <Card key={p.id}>
            <H2>{p.name}</H2>
            <div className="space-y-5">
              <ScaleRow label="How it works here today" value={r.how} onChange={(v) => set(p.id, { how: v })} low={p.low} high={p.high} />
              <ScaleRow
                label="How much this matters"
                value={r.matters}
                onChange={(v) => set(p.id, { matters: v })}
                low={IMPORTANCE_LABELS.low}
                high={IMPORTANCE_LABELS.high}
              />
              <div>
                <p className="mb-1 text-sm font-bold uppercase tracking-wider text-mute">Evidence</p>
                <div className="grid gap-1.5 sm:grid-cols-3">
                  {tags.map((t) => {
                    const on = r.evidence === t;
                    return (
                      <button
                        key={t}
                        onClick={() => set(p.id, { evidence: t })}
                        className={`min-h-12 rounded-lg px-3 py-2 text-left ${on ? "bg-accent text-accentink" : "border border-line bg-panel2 text-ink hover:border-mute"}`}
                      >
                        <span className="block font-bold">{EVIDENCE[t].name}</span>
                        <span className={`block text-sm ${on ? "" : "text-mute"}`}>{EVIDENCE[t].question}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Card>
        );
      })}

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
        {!done && <p className="text-sm text-mute">Answer all three questions for every practice.</p>}
      </div>
      {status}
      {captions}
    </div>
  );
}
