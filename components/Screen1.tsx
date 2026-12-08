"use client";

import { uid } from "@/lib/state";
import { ANCHOR_CAPTION, LIMITS, ROLE_LABEL, SIDE_LABEL, T, THRESHOLD_LABELS } from "@/lib/theory";
import type { Person, Practice, QuorumState, Role, Side } from "@/lib/types";
import { Blocked, Button, Caption, Card, Field, H2, inputCls } from "./ui";

type Props = { s: QuorumState; update: (p: Partial<QuorumState>) => void };

export function setupBlockers(s: QuorumState): string[] {
  const out: string[] = [];
  if (!s.companyA.trim() || !s.companyB.trim()) out.push("Name both companies");
  if (s.people.length < LIMITS.MIN_PEOPLE || s.people.some((p) => !p.name.trim()))
    out.push(`Name ${LIMITS.MIN_PEOPLE}-${LIMITS.MAX_PEOPLE} people`);
  for (const side of ["A", "B"] as Side[])
    if (s.people.filter((p) => p.side === side).length < T.MIN_PER_SIDE)
      out.push(`At least ${T.MIN_PER_SIDE} people from ${s[side === "A" ? "companyA" : "companyB"] || SIDE_LABEL[side]}`);
  if (!s.people.some((p) => p.role === "LEADER")) out.push("Mark at least one leader");
  if (s.practices.length < LIMITS.MIN_PRACTICE_LIST || s.practices.some((p) => !p.name.trim() || !p.low.trim() || !p.high.trim()))
    out.push(`${LIMITS.MIN_PRACTICE_LIST}-${LIMITS.MAX_PRACTICE_LIST} practices, each with a name and both anchors`);
  return out;
}

export default function Screen1({ s, update }: Props) {
  const locked = Object.values(s.predictions).some((p) => p.lockedAt) || s.submitted.length > 0;
  const setPerson = (id: string, x: Partial<Person>) => update({ people: s.people.map((p) => (p.id === id ? { ...p, ...x } : p)) });
  const setPractice = (id: string, x: Partial<Practice>) =>
    update({ practices: s.practices.map((p) => (p.id === id ? { ...p, ...x } : p)) });
  const blockers = setupBlockers(s);

  return (
    <div className="space-y-6">
      {locked && (
        <p className="rounded-lg border border-accent p-3 font-semibold text-accent">
          Predictions or scores are already in. People and practices are locked so the evidence stays comparable.
        </p>
      )}
      <Card>
        <H2>The two companies</H2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Company A">
            <input className={`${inputCls} text-lg`} disabled={locked} value={s.companyA} placeholder="Kodas" onChange={(e) => update({ companyA: e.target.value })} />
          </Field>
          <Field label="Company B">
            <input className={`${inputCls} text-lg`} disabled={locked} value={s.companyB} placeholder="Brenner Software" onChange={(e) => update({ companyB: e.target.value })} />
          </Field>
        </div>
      </Card>

      <Card>
        <H2>People</H2>
        <p className="-mt-1 mb-3 text-mute">
          {LIMITS.MIN_PEOPLE}-{LIMITS.MAX_PEOPLE} people. {THRESHOLD_LABELS.MIN_PER_SIDE}. At least one leader.
        </p>
        <div className="space-y-3">
          {s.people.map((p, i) => (
            <div key={p.id} className="grid grid-cols-2 gap-2 rounded-lg bg-panel2 p-3 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
              <input className={`${inputCls} col-span-2 sm:col-span-1`} disabled={locked} placeholder={`Name ${i + 1}`} value={p.name} onChange={(e) => setPerson(p.id, { name: e.target.value })} />
              <select className={inputCls} disabled={locked} value={p.side} onChange={(e) => setPerson(p.id, { side: e.target.value as Side })} aria-label="Company">
                <option value="A">{s.companyA || SIDE_LABEL.A}</option>
                <option value="B">{s.companyB || SIDE_LABEL.B}</option>
              </select>
              <select className={inputCls} disabled={locked} value={p.role} onChange={(e) => setPerson(p.id, { role: e.target.value as Role })} aria-label="Role">
                <option value="LEADER">{ROLE_LABEL.LEADER}</option>
                <option value="STAFF">{ROLE_LABEL.STAFF}</option>
              </select>
              {!locked && (
                <Button variant="ghost" className="col-span-2 sm:col-span-1" disabled={s.people.length <= LIMITS.MIN_PEOPLE} onClick={() => update({ people: s.people.filter((x) => x.id !== p.id) })}>
                  Remove
                </Button>
              )}
            </div>
          ))}
        </div>
        {!locked && (
          <Button
            variant="outline"
            className="mt-3"
            disabled={s.people.length >= LIMITS.MAX_PEOPLE}
            onClick={() => update({ people: [...s.people, { id: uid(), name: "", side: s.people.length % 2 ? "B" : "A", role: "STAFF" }] })}
          >
            Add person ({s.people.length}/{LIMITS.MAX_PEOPLE})
          </Button>
        )}
      </Card>

      <Card>
        <H2>Practices</H2>
        <p className="-mt-1 mb-3 text-mute">
          {LIMITS.MIN_PRACTICE_LIST}-{LIMITS.MAX_PRACTICE_LIST} practices. Each scale has a named 1 and a named 5.
        </p>
        <div className="space-y-3">
          {s.practices.map((p, i) => (
            <div key={p.id} className="space-y-2 rounded-lg bg-panel2 p-3">
              <input className={`${inputCls} font-semibold`} disabled={locked} placeholder={`Practice ${i + 1}`} value={p.name} onChange={(e) => setPractice(p.id, { name: e.target.value })} />
              <div className="grid gap-2 sm:grid-cols-2">
                <label className="flex items-center gap-2">
                  <span className="num w-8 shrink-0 text-center text-lg font-extrabold text-accent">1 =</span>
                  <input className={inputCls} disabled={locked} placeholder="what 1 looks like" value={p.low} onChange={(e) => setPractice(p.id, { low: e.target.value })} />
                </label>
                <label className="flex items-center gap-2">
                  <span className="num w-8 shrink-0 text-center text-lg font-extrabold text-accent">5 =</span>
                  <input className={inputCls} disabled={locked} placeholder="what 5 looks like" value={p.high} onChange={(e) => setPractice(p.id, { high: e.target.value })} />
                </label>
              </div>
              {!locked && (
                <Button variant="ghost" className="px-0" disabled={s.practices.length <= LIMITS.MIN_PRACTICE_LIST} onClick={() => update({ practices: s.practices.filter((x) => x.id !== p.id) })}>
                  Remove practice
                </Button>
              )}
            </div>
          ))}
        </div>
        {!locked && (
          <Button
            variant="outline"
            className="mt-3"
            disabled={s.practices.length >= LIMITS.MAX_PRACTICE_LIST}
            onClick={() => update({ practices: [...s.practices, { id: uid(), name: "", low: "", high: "" }] })}
          >
            Add practice ({s.practices.length}/{LIMITS.MAX_PRACTICE_LIST})
          </Button>
        )}
        <Caption>{ANCHOR_CAPTION}</Caption>
      </Card>

      <div className="flex flex-col items-end">
        <Button disabled={blockers.length > 0} onClick={() => update({ step: 2 })}>
          Continue to leader predictions
        </Button>
        <Blocked items={blockers} />
      </div>
    </div>
  );
}
