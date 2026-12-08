"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { decide, names } from "@/lib/decision";
import { sampleState } from "@/lib/sample";
import { leaders } from "@/lib/scoring";
import { clearLocal, decodeState, emptyState, loadLocal, saveLocal, SHARE_PARAM, uid } from "@/lib/state";
import { DEFAULT_PRACTICES, MODEL_MAP } from "@/lib/theory";
import type { QuorumState, SampleVariant } from "@/lib/types";
import Screen1 from "./Screen1";
import { setupIssues } from "@/lib/validation";
import Screen2 from "./Screen2";
import Screen3 from "./Screen3";
import Screen4 from "./Screen4";
import Screen5 from "./Screen5";
import { Button } from "./ui";
import { MotionConfig } from "motion/react";

const STEPS = ["Set up", "Predict", "Score", "Read", "Record"] as const;

export default function QuorumApp() {
  const [s, setS] = useState<QuorumState>(emptyState);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState<QuorumState | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get(SHARE_PARAM);
    const fromLink = code ? decodeState(code) : null;
    if (fromLink) {
      setS(fromLink);
      window.history.replaceState(null, "", window.location.pathname);
    } else setSaved(loadLocal());
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready && s.step > 0) saveLocal(s);
  }, [s, ready]);

  const update = useCallback((p: Partial<QuorumState>) => {
    setS((prev) => {
      const next = { ...prev, ...p };
      if (p.step !== undefined && p.step !== prev.step) window.scrollTo({ top: 0 });
      return next;
    });
  }, []);

  const f = useMemo(() => decide(s), [s]);

  const reachable = (i: number): boolean => {
    if (i === 1) return true;
    if (i === 2) return setupIssues(s).length === 0;
    if (i === 3) return reachable(2) && leaders(s).every((l) => !!s.predictions[l.id]?.lockedAt);
    return s.revealed;
  };

  const loadSample = (variant: SampleVariant = "R4") => setS(sampleState(variant));

  const startNew = () =>
    setS({
      ...emptyState(),
      step: 1,
      people: [
        { id: uid(), name: "", side: "A", role: "LEADER" },
        { id: uid(), name: "", side: "A", role: "STAFF" },
        { id: uid(), name: "", side: "B", role: "LEADER" },
        { id: uid(), name: "", side: "B", role: "STAFF" },
      ],
      practices: DEFAULT_PRACTICES.map((p) => ({ ...p })),
    });

  if (!ready) return <main className="min-h-dvh" />;

  if (s.step === 0)
    return (
      <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center px-5 py-10">
        <p className="kicker border-b border-ink pb-2 text-mute">Culture clash brief · post-merger integration</p>
        <h1 className="display mt-6 text-7xl sm:text-8xl">
          Quorum<span className="text-accent">.</span>
        </h1>
        <p className="display mt-6 text-3xl leading-tight sm:text-4xl">
          Two companies merge. Find out where their cultures will clash, with evidence, before it costs too much.
        </p>
        <ol className="mt-8 grid gap-3 border-y border-line py-5 text-[15px] text-mute sm:grid-cols-3">
          <li>
            <span className="stat block text-accent">01</span>Leaders seal a prediction first.
          </li>
          <li>
            <span className="stat block text-accent">02</span>Everyone scores in private, one at a time.
          </li>
          <li>
            <span className="stat block text-accent">03</span>The evidence names one next step, with an owner.
          </li>
        </ol>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Button onClick={() => loadSample()} className="text-lg">
            Load sample merger
          </Button>
          <Button variant="outline" onClick={startNew} className="text-lg">
            Start a new merger
          </Button>
        </div>
        {saved && saved.step > 0 && (
          <Button variant="ghost" className="mt-3 self-start px-0 underline" onClick={() => setS(saved)}>
            Continue saved merger{saved.companyA ? `: ${saved.companyA} and ${saved.companyB}` : ""}
          </Button>
        )}
        <p className="mt-10 text-sm text-dim">No login. No server. Everything stays in this browser or in the share link. Use it on one shared screen and take turns.</p>
      </main>
    );

  const n = names(s);
  const showNames = !!(s.companyA.trim() && s.companyB.trim());
  const variant = s.sample?.variant;
  const demo: [SampleVariant, string][] = [
    ["R4", "Clear evidence"],
    ["R3", "Mostly assumed"],
    ["R2", "Spread out"],
  ];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh">
        <header className="sticky top-0 z-20 border-b border-ink bg-bg/95 backdrop-blur">
          <div className="mx-auto flex min-h-[56px] max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2">
            <button className="display text-[28px] leading-none" onClick={() => update({ step: 0 })}>
              Quorum<span className="text-accent">.</span>
            </button>
            {showNames && (
              <p className="kicker flex min-w-0 items-center gap-2 truncate text-mute">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-markA" /> {n.A}
                <span className="text-dim">/</span>
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-markB" /> {n.B}
              </p>
            )}
          </div>
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-2 pb-2 sm:px-4">
            <nav className="overflow-x-auto" aria-label="Steps">
              <ol className="flex min-w-max">
                {STEPS.map((name, i) => {
                  const k = (i + 1) as 1 | 2 | 3 | 4 | 5;
                  const on = s.step === k;
                  const ok = reachable(k);
                  return (
                    <li key={name}>
                      <button
                        disabled={!ok}
                        onClick={() => update({ step: k })}
                        className={`min-h-9 border-b-2 px-1.5 text-[13px] font-semibold sm:px-2.5 sm:text-sm ${
                          on ? "border-accent text-ink" : ok ? "border-transparent text-mute hover:text-ink" : "border-transparent text-dim/60"
                        }`}
                      >
                        {k}. {name}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>
            {variant && s.step === 4 && (
              <div className="flex items-center gap-1" role="group" aria-label="Sample merger scenario">
                <span className="kicker mr-1 text-dim">Demo</span>
                {demo.map(([v, label]) => (
                  <button
                    key={v}
                    onClick={() => loadSample(v)}
                    aria-pressed={variant === v}
                    className={`min-h-8 border px-2 text-xs font-semibold ${variant === v ? "border-ink bg-ink text-bg" : "border-line text-mute hover:border-ink hover:text-ink"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6">
          {s.step === 1 && <Screen1 s={s} update={update} />}
          {s.step === 2 && <Screen2 s={s} update={update} />}
          {s.step === 3 && <Screen3 s={s} update={update} />}
          {s.step === 4 && <Screen4 s={s} f={f} update={update} />}
          {s.step === 5 && <Screen5 s={s} f={f} update={update} />}

          <footer className="mt-14 border-t border-ink pt-6 text-sm text-mute">
            <p className="kicker mb-3 text-ink">Course models in this app</p>
            <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
              {MODEL_MAP.map((m) => (
                <li key={m.model}>
                  <span className="font-semibold text-ink">{m.model}</span> - {m.screen}
                </li>
              ))}
            </ul>
            <div className="mt-6">
              {confirmReset ? (
                <span className="flex flex-wrap items-center gap-3">
                  Clear this merger from this browser?
                  <Button
                    variant="outline"
                    onClick={() => {
                      clearLocal();
                      setSaved(null);
                      setConfirmReset(false);
                      setS(emptyState());
                    }}
                  >
                    Yes, clear it
                  </Button>
                  <Button variant="ghost" onClick={() => setConfirmReset(false)}>
                    Cancel
                  </Button>
                </span>
              ) : (
                <Button variant="ghost" className="px-0" onClick={() => setConfirmReset(true)}>
                  Start over
                </Button>
              )}
            </div>
          </footer>
        </main>
      </div>
    </MotionConfig>
  );
}
