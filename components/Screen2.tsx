"use client";

import { useState } from "react";
import { names } from "@/lib/decision";
import { leaders } from "@/lib/scoring";
import { CONFIDENCE_LABELS, LIMITS, PREDICT_CAPTION, ROLE_LABEL, THEORY } from "@/lib/theory";
import type { QuorumState } from "@/lib/types";
import { Button, Caption, Card, H2, ScaleRow } from "./ui";

type Props = { s: QuorumState; update: (p: Partial<QuorumState>) => void };

export default function Screen2({ s, update }: Props) {
  const ls = leaders(s);
  const pending = ls.filter((l) => !s.predictions[l.id]?.lockedAt);
  const filed = ls.filter((l) => s.predictions[l.id]?.lockedAt);
  const [current, setCurrent] = useState<string | null>(null);
  const [handover, setHandover] = useState(true);
  const [picks, setPicks] = useState<string[]>([]);
  const [confidence, setConfidence] = useState<number | undefined>();
  const active = pending.find((l) => l.id === current) ?? pending[0];
  const n = names(s);

  const status = (
    <div className="rounded-xl border border-line bg-panel p-4">
      <p className="num text-xl font-extrabold">
        {filed.length} of {ls.length} leaders have filed a prediction
      </p>
      <p className="text-mute">{filed.length ? `Sealed: ${filed.map((l) => l.name).join(", ")}` : "Nothing filed yet."}</p>
      {pending.length > 0 && <p className="text-mute">Waiting for: {pending.map((l) => l.name).join(", ")}</p>}
    </div>
  );
  const caption = (
    <Card>
      <Caption model={THEORY.overconfidence.name}>
        {THEORY.overconfidence.def} {PREDICT_CAPTION}
      </Caption>
    </Card>
  );

  if (!active)
    return (
      <div className="space-y-6">
        {status}
        <Card>
          <p className="text-2xl font-extrabold">All predictions are sealed. Nobody can see them until the reveal.</p>
          <div className="mt-4 flex justify-end">
            <Button onClick={() => update({ step: 3 })}>Start scoring</Button>
          </div>
        </Card>
        {caption}
      </div>
    );

  if (handover)
    return (
      <div className="space-y-6">
        {status}
        <Card className="text-center">
          <p className="text-mute">Leaders only. Pass the screen to</p>
          <p className="mt-1 text-4xl font-extrabold">{active.name}</p>
          <p className="text-mute">
            {ROLE_LABEL.LEADER}, {n[active.side]}
          </p>
          <Button className="mt-5" onClick={() => setHandover(false)}>
            I am {active.name} - predict
          </Button>
          {pending.length > 1 && (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {pending
                .filter((l) => l.id !== active.id)
                .map((l) => (
                  <Button key={l.id} variant="outline" onClick={() => setCurrent(l.id)}>
                    {l.name} goes first
                  </Button>
                ))}
            </div>
          )}
        </Card>
        {caption}
      </div>
    );

  const toggle = (id: string) =>
    setPicks((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < LIMITS.PICKS ? [...p, id] : p));
  const ready = picks.length === LIMITS.PICKS && confidence !== undefined;

  return (
    <div className="space-y-6">
      <div className="sticky top-[60px] z-10 rounded-xl border-2 border-accent bg-bg/95 p-4 backdrop-blur">
        <p className="text-sm font-semibold text-mute">Predicting as:</p>
        <p className="text-3xl font-extrabold">
          {active.name} ({n[active.side]}, {ROLE_LABEL.LEADER})
        </p>
      </div>
      <Card>
        <H2>Which two practices will clash most?</H2>
        <p className="num mb-3 text-mute">
          Pick exactly {LIMITS.PICKS}. {picks.length}/{LIMITS.PICKS} picked.
        </p>
        <div className="grid gap-2">
          {s.practices.map((p) => {
            const on = picks.includes(p.id);
            const full = !on && picks.length >= LIMITS.PICKS;
            return (
              <button
                key={p.id}
                disabled={full}
                onClick={() => toggle(p.id)}
                className={`min-h-12 rounded-lg border-2 px-4 py-3 text-left text-lg font-semibold ${
                  on ? "border-accent bg-panel2 text-accent" : "border-line bg-panel text-ink disabled:text-dim"
                }`}
              >
                {on ? "Picked - " : ""}
                {p.name}
              </button>
            );
          })}
        </div>
      </Card>
      <Card>
        <ScaleRow label="How confident are you?" value={confidence} onChange={setConfidence} low={CONFIDENCE_LABELS.low} high={CONFIDENCE_LABELS.high} />
      </Card>
      <div className="flex flex-col items-end gap-2">
        <Button
          disabled={!ready}
          onClick={() => {
            update({
              predictions: { ...s.predictions, [active.id]: { practiceIds: picks, confidence, lockedAt: new Date().toISOString() } },
            });
            setPicks([]);
            setConfidence(undefined);
            setCurrent(null);
            setHandover(true);
            window.scrollTo({ top: 0 });
          }}
        >
          Seal my prediction
        </Button>
        <p className="text-sm text-mute">Once sealed it cannot be changed, and nobody sees it until the reveal.</p>
      </div>
      {caption}
    </div>
  );
}
