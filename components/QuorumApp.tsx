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
      <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-5 py-10">
        <p className="text-5xl font-extrabold tracking-tight sm:text-6xl">
          Quorum<span className="text-accent">.</span>
        </p>
        <p className="mt-4 text-xl text-mute">
          Two companies merge. Find out where their cultures will clash - with evidence, before it costs too much.
        </p>
        <p className="mt-2 text-mute">Leaders predict first. Then everyone scores in private. Use it on one shared screen and take turns.</p>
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
        <p className="mt-10 text-sm text-dim">No login. No server. Everything stays in this browser or in the share link.</p>
      </main>
    );

  const n = names(s);
  const showChip = !!(s.companyA.trim() && s.companyB.trim());

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex h-[60px] max-w-4xl items-center justify-between gap-3 px-4">
          <button className="text-2xl font-extrabold tracking-tight" onClick={() => update({ step: 0 })}>
            Quorum<span className="text-accent">.</span>
          </button>
          {showChip && (
            <span className="truncate rounded-full border-2 border-accent px-3 py-1 text-sm font-bold text-accent">
              A {n.A} / B {n.B}
            </span>
          )}
        </div>
        <nav className="mx-auto max-w-4xl overflow-x-auto px-1 pb-2 sm:px-2" aria-label="Steps">
          <ol className="flex min-w-max gap-0.5 sm:gap-1">
            {STEPS.map((name, i) => {
              const n = (i + 1) as 1 | 2 | 3 | 4 | 5;
              const on = s.step === n;
              const ok = reachable(n);
              return (
                <li key={name}>
                  <button
                    disabled={!ok}
                    onClick={() => update({ step: n })}
                    className={`min-h-10 rounded-md px-1.5 text-[13px] font-semibold sm:px-3 sm:text-sm ${
                      on ? "bg-panel2 text-accent" : ok ? "text-mute hover:text-ink" : "text-dim/60"
                    }`}
                  >
                    {n}. {name}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6">
        {s.step === 1 && <Screen1 s={s} update={update} />}
        {s.step === 2 && <Screen2 s={s} update={update} />}
        {s.step === 3 && <Screen3 s={s} update={update} />}
        {s.step === 4 && <Screen4 s={s} f={f} update={update} onSample={loadSample} />}
        {s.step === 5 && <Screen5 s={s} f={f} update={update} />}

        <footer className="mt-12 border-t border-line pt-6 text-sm text-dim">
          <p className="mb-2 font-semibold text-mute">Course models in this app</p>
          <ul className="space-y-0.5">
            {MODEL_MAP.map((m) => (
              <li key={m.model}>
                {m.model} - {m.screen}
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
