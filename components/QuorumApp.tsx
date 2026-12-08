"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { decide } from "@/lib/decision";
import { sampleState } from "@/lib/sample";
import { clearLocal, decodeState, emptyState, loadLocal, saveLocal, SHARE_PARAM, uid } from "@/lib/state";
import { CONDITIONS, MODEL_MAP } from "@/lib/theory";
import type { Condition, QuorumState } from "@/lib/types";
import Screen1 from "./Screen1";
import Screen2, { setupBlockers } from "./Screen2";
import Screen3 from "./Screen3";
import Screen4 from "./Screen4";
import Screen5 from "./Screen5";
import { browserZone } from "./time";
import { Button } from "./ui";

const STEPS = ["Classify", "Set up", "Score", "The read", "Record"] as const;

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

  const d = useMemo(() => decide(s), [s]);

  const reachable = (i: number): boolean => {
    if (i === 1) return true;
    if (i === 2) return s.decisionType === "NONPROGRAMMED" && !!s.question.trim() && !!s.condition;
    if (i === 3) return reachable(2) && setupBlockers(s).length === 0;
    return s.revealed;
  };

  const loadSample = (variant: "R1" | "R4" = "R1", condition: Condition = "RISK") => setS(sampleState(variant, condition));

  const startNew = () => {
    const tz = browserZone();
    setS({
      ...emptyState(),
      step: 1,
      members: [
        { id: uid(), name: "", country: "", timezone: tz },
        { id: uid(), name: "", country: "", timezone: tz },
      ],
      options: [
        { id: uid(), name: "", description: "" },
        { id: uid(), name: "", description: "" },
      ],
      criteria: [
        { id: uid(), name: "", weight: 0 },
        { id: uid(), name: "", weight: 0 },
        { id: uid(), name: "", weight: 0 },
      ],
    });
  };

  if (!ready) return <main className="min-h-dvh" />;

  if (s.step === 0)
    return (
      <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-5 py-10">
        <p className="text-5xl font-extrabold tracking-tight sm:text-6xl">
          Quorum<span className="text-accent">.</span>
        </p>
        <p className="mt-4 text-xl text-mute">
          One big decision. Hidden scores, so every voice counts. A record everyone acknowledges.
        </p>
        <p className="mt-2 text-mute">Use it on one shared screen during a call. Take turns.</p>
        <div className="mt-8 grid gap-3 sm:grid-cols-2">
          <Button onClick={() => loadSample()} className="text-lg">
            Load sample decision
          </Button>
          <Button variant="outline" onClick={startNew} className="text-lg">
            Start a new decision
          </Button>
        </div>
        {saved && saved.step > 0 && (
          <Button variant="ghost" className="mt-3 self-start px-0 underline" onClick={() => setS(saved)}>
            Continue saved decision{saved.question ? `: "${saved.question.slice(0, 50)}"` : ""}
          </Button>
        )}
        <p className="mt-10 text-sm text-dim">No login. No server. Everything stays in this browser or in the share link.</p>
      </main>
    );

  const showChip = s.decisionType === "NONPROGRAMMED" && s.condition;

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-20 border-b border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex h-[60px] max-w-4xl items-center justify-between gap-3 px-4">
          <button className="text-2xl font-extrabold tracking-tight" onClick={() => update({ step: 0 })}>
            Quorum<span className="text-accent">.</span>
          </button>
          {showChip && (
            <span
              className={`rounded-full px-3 py-1 text-sm font-extrabold uppercase tracking-wider ${
                s.condition === "UNCERTAINTY" ? "border-2 border-accent text-accent" : "bg-accent text-accentink"
              }`}
              title={CONDITIONS[s.condition!].definition}
            >
              {CONDITIONS[s.condition!].name}
            </span>
          )}
        </div>
        <nav className="mx-auto max-w-4xl overflow-x-auto px-2 pb-2" aria-label="Steps">
          <ol className="flex min-w-max gap-1">
            {STEPS.map((name, i) => {
              const n = (i + 1) as 1 | 2 | 3 | 4 | 5;
              const on = s.step === n;
              const ok = reachable(n);
              return (
                <li key={name}>
                  <button
                    disabled={!ok}
                    onClick={() => update({ step: n })}
                    className={`min-h-10 rounded-md px-3 text-sm font-semibold ${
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
        {s.question && s.step > 1 && <p className="mb-4 text-lg font-semibold text-mute">{s.question}</p>}
        {s.step === 1 && <Screen1 s={s} update={update} />}
        {s.step === 2 && <Screen2 s={s} update={update} />}
        {s.step === 3 && <Screen3 s={s} update={update} />}
        {s.step === 4 && <Screen4 s={s} d={d} update={update} onSample={loadSample} />}
        {s.step === 5 && <Screen5 s={s} d={d} update={update} />}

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
                Clear this decision from this browser?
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
  );
}
