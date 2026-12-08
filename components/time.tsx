"use client";

import type { QuorumState } from "@/lib/types";

export function toLocalInput(iso?: string) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function formatIn(iso: string, timeZone: string) {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      timeZone,
      weekday: "short",
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(new Date(iso));
  } catch {
    return "invalid time zone";
  }
}

export const browserZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

export function DeadlineTimes({ s }: { s: QuorumState }) {
  if (!s.deadlineUtc) return <p className="mt-3 text-sm text-dim">No deadline set.</p>;
  const rows = s.members.length
    ? s.members.map((m) => ({ key: m.id, who: `${m.name || "?"} (${m.country || "?"})`, tz: m.timezone }))
    : [{ key: "you", who: "You", tz: browserZone() }];
  return (
    <div className="mt-4">
      <p className="mb-2 text-sm font-semibold text-mute">Deadline in each member&apos;s local time</p>
      <ul className="num divide-y divide-line rounded-lg border border-line">
        {rows.map((r) => (
          <li key={r.key} className="flex flex-wrap justify-between gap-x-4 px-3 py-2">
            <span className="font-semibold">{r.who}</span>
            <span>
              {formatIn(s.deadlineUtc!, r.tz)} <span className="text-dim">- {r.tz}</span>
            </span>
          </li>
        ))}
      </ul>
      {!s.members.length && <p className="mt-2 text-sm text-dim">Each member&apos;s time appears once you add them on Set up.</p>}
    </div>
  );
}

export function timeZones(): string[] {
  try {
    const fn = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf;
    if (fn) return fn("timeZone");
  } catch {
    /* fall through */
  }
  return ["UTC", "Europe/Vilnius", "Europe/Lisbon", "Europe/Warsaw", "Europe/Berlin", "Europe/London", "America/New_York", "Asia/Tokyo"];
}
