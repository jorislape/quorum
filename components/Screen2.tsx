"use client";

import { useMemo } from "react";
import { uid } from "@/lib/state";
import {
  CRITERIA_LOCK_CAPTION,
  DA_DEFINITION,
  DA_ROLE_CAPTION,
  LENS_MODEL,
  LENSES,
  MATRIX_MODEL,
  MAX_CRITERIA,
  MAX_MEMBERS,
  MAX_OPTIONS,
  MIN_CRITERIA,
  MIN_MEMBERS,
  MIN_OPTIONS,
} from "@/lib/theory";
import type { QuorumState } from "@/lib/types";
import { browserZone, DeadlineTimes, timeZones } from "./time";
import { Blocked, Button, Caption, Card, Field, H2, inputCls } from "./ui";

type Props = { s: QuorumState; update: (p: Partial<QuorumState>) => void };

export function setupBlockers(s: QuorumState): string[] {
  const out: string[] = [];
  const named = s.members.filter((m) => m.name.trim());
  if (named.length < MIN_MEMBERS || named.length !== s.members.length) out.push(`Name ${MIN_MEMBERS}-${MAX_MEMBERS} members`);
  if (!s.devilsAdvocateId || !s.members.some((m) => m.id === s.devilsAdvocateId)) out.push("Assign a devil's advocate");
  const answered = LENSES.filter((l) => s.lenses[l.id]?.trim()).length;
  if (answered < 4) out.push(`Answer all four lenses (${answered}/4)`);
  if (s.options.length < MIN_OPTIONS || s.options.some((o) => !o.name.trim())) out.push(`Name ${MIN_OPTIONS}-${MAX_OPTIONS} options`);
  if (!s.criteriaLocked) out.push("Lock the criteria");
  return out;
}

export function criteriaBlockers(s: QuorumState): string[] {
  const out: string[] = [];
  if (s.criteria.length < MIN_CRITERIA || s.criteria.some((c) => !c.name.trim())) out.push(`Name ${MIN_CRITERIA}-${MAX_CRITERIA} criteria`);
  const total = s.criteria.reduce((a, c) => a + (c.weight || 0), 0);
  if (total !== 100) out.push(`Weights total ${total}%, must be exactly 100%`);
  return out;
}

export default function Screen2({ s, update }: Props) {
  const zones = useMemo(() => timeZones(), []);
  const total = s.criteria.reduce((a, c) => a + (c.weight || 0), 0);
  const remaining = 100 - total;
  const answered = LENSES.filter((l) => s.lenses[l.id]?.trim()).length;
  const cBlock = criteriaBlockers(s);
  const blockers = setupBlockers(s);

  const setMember = (id: string, x: Partial<QuorumState["members"][number]>) =>
    update({ members: s.members.map((m) => (m.id === id ? { ...m, ...x } : m)) });

  return (
    <div className="space-y-6">
      <Card>
        <H2 tag="a">Members</H2>
        <div className="space-y-3">
          {s.members.map((m, i) => (
            <div key={m.id} className="grid gap-2 rounded-lg bg-panel2 p-3 sm:grid-cols-[1fr_1fr_1.4fr_auto]">
              <input className={inputCls} placeholder={`Name ${i + 1}`} value={m.name} onChange={(e) => setMember(m.id, { name: e.target.value })} />
              <input className={inputCls} placeholder="Country" value={m.country} onChange={(e) => setMember(m.id, { country: e.target.value })} />
              <select className={inputCls} value={m.timezone} onChange={(e) => setMember(m.id, { timezone: e.target.value })} aria-label="Time zone">
                {zones.map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </select>
              <Button
                variant="ghost"
                disabled={s.members.length <= MIN_MEMBERS}
                onClick={() =>
                  update({
                    members: s.members.filter((x) => x.id !== m.id),
                    devilsAdvocateId: s.devilsAdvocateId === m.id ? undefined : s.devilsAdvocateId,
                  })
                }
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
        <Button
          variant="outline"
          className="mt-3"
          disabled={s.members.length >= MAX_MEMBERS}
          onClick={() => update({ members: [...s.members, { id: uid(), name: "", country: "", timezone: browserZone() }] })}
        >
          Add member ({s.members.length}/{MAX_MEMBERS})
        </Button>

        <div className="mt-5">
          <Field label="Devil's advocate">
            <select
              className={`${inputCls} text-lg`}
              value={s.devilsAdvocateId ?? ""}
              onChange={(e) => update({ devilsAdvocateId: e.target.value || undefined })}
            >
              <option value="">Choose a member</option>
              {s.members
                .filter((m) => m.name.trim())
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
            </select>
          </Field>
          <Caption>
            {DA_DEFINITION} {DA_ROLE_CAPTION}
          </Caption>
        </div>
        <DeadlineTimes s={s} />
      </Card>

      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <H2 tag="b">The four lenses</H2>
          <span className={`num text-xl font-extrabold ${answered === 4 ? "text-accent" : "text-mute"}`}>{answered}/4</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {LENSES.map((l) => (
            <div key={l.id} className={`rounded-xl border-2 p-4 ${s.lenses[l.id]?.trim() ? "border-accent" : "border-line"}`}>
              <p className="text-lg font-bold">{l.name}</p>
              <p className="mb-2 text-mute">{l.prompt}</p>
              <input
                className={inputCls}
                placeholder="One line from the team"
                value={s.lenses[l.id]}
                onChange={(e) => update({ lenses: { ...s.lenses, [l.id]: e.target.value } })}
              />
            </div>
          ))}
        </div>
        <Caption model={LENS_MODEL}>Four ways to look at the same decision before scoring it.</Caption>
      </Card>

      <Card>
        <H2 tag="c">Options</H2>
        <div className="space-y-3">
          {s.options.map((o, i) => (
            <div key={o.id} className="grid gap-2 rounded-lg bg-panel2 p-3 sm:grid-cols-[1fr_2fr_auto]">
              <input
                className={inputCls}
                placeholder={`Option ${i + 1}`}
                value={o.name}
                onChange={(e) => update({ options: s.options.map((x) => (x.id === o.id ? { ...x, name: e.target.value } : x)) })}
              />
              <input
                className={inputCls}
                placeholder="One line of description"
                value={o.description}
                onChange={(e) => update({ options: s.options.map((x) => (x.id === o.id ? { ...x, description: e.target.value } : x)) })}
              />
              <Button variant="ghost" disabled={s.options.length <= MIN_OPTIONS} onClick={() => update({ options: s.options.filter((x) => x.id !== o.id) })}>
                Remove
              </Button>
            </div>
          ))}
        </div>
        <Button
          variant="outline"
          className="mt-3"
          disabled={s.options.length >= MAX_OPTIONS}
          onClick={() => update({ options: [...s.options, { id: uid(), name: "", description: "" }] })}
        >
          Add option ({s.options.length}/{MAX_OPTIONS})
        </Button>
      </Card>

      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <H2 tag="d">Criteria and weights</H2>
          <span className={`num text-xl font-extrabold ${remaining === 0 ? "text-accent" : "text-ink"}`}>
            {remaining === 0 ? "100% allocated" : remaining > 0 ? `${remaining}% remaining` : `${-remaining}% over`}
          </span>
        </div>
        <div className="space-y-3">
          {s.criteria.map((c, i) => (
            <div key={c.id} className="grid grid-cols-[1fr_6.5rem] gap-2 rounded-lg bg-panel2 p-3 sm:grid-cols-[1fr_8rem_auto]">
              <input
                className={inputCls}
                disabled={s.criteriaLocked}
                placeholder={`Criterion ${i + 1}`}
                value={c.name}
                onChange={(e) => update({ criteria: s.criteria.map((x) => (x.id === c.id ? { ...x, name: e.target.value } : x)) })}
              />
              <div className="relative">
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100}
                  className={`${inputCls} num pr-8`}
                  disabled={s.criteriaLocked}
                  value={Number.isFinite(c.weight) ? c.weight : ""}
                  onChange={(e) =>
                    update({ criteria: s.criteria.map((x) => (x.id === c.id ? { ...x, weight: Math.max(0, Math.round(Number(e.target.value) || 0)) } : x)) })
                  }
                  aria-label={`Weight for ${c.name || `criterion ${i + 1}`}`}
                />
                <span className="pointer-events-none absolute right-3 top-3 text-mute">%</span>
              </div>
              {!s.criteriaLocked && (
                <Button
                  variant="ghost"
                  className="col-span-2 sm:col-span-1"
                  disabled={s.criteria.length <= MIN_CRITERIA}
                  onClick={() => update({ criteria: s.criteria.filter((x) => x.id !== c.id) })}
                >
                  Remove
                </Button>
              )}
            </div>
          ))}
        </div>
        {!s.criteriaLocked && (
          <Button
            variant="outline"
            className="mt-3"
            disabled={s.criteria.length >= MAX_CRITERIA}
            onClick={() => update({ criteria: [...s.criteria, { id: uid(), name: "", weight: 0 }] })}
          >
            Add criterion ({s.criteria.length}/{MAX_CRITERIA})
          </Button>
        )}

        <div className="mt-5 rounded-lg border border-line p-4">
          {s.criteriaLocked ? (
            <p className="text-lg font-bold text-accent">Criteria locked. They cannot be edited now.</p>
          ) : (
            <>
              <Button disabled={cBlock.length > 0} onClick={() => update({ criteriaLocked: true })}>
                Lock criteria
              </Button>
              <Blocked items={cBlock} />
            </>
          )}
          <Caption model={MATRIX_MODEL}>{CRITERIA_LOCK_CAPTION}</Caption>
        </div>
      </Card>

      <div className="flex flex-col items-end">
        <Button disabled={blockers.length > 0} onClick={() => update({ step: 3 })}>
          Start independent scoring
        </Button>
        <Blocked items={blockers} />
      </div>
    </div>
  );
}
