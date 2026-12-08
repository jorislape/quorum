"use client";

import { useState } from "react";
import type { Decision } from "@/lib/decision";
import { chatCopy } from "@/lib/record";
import { encodeState, SHARE_PARAM } from "@/lib/state";
import { ACK_CAPTION, CHAT_COPY_CAPTION, CHAT_COPY_MAX_CHARS, CONDITIONS, ESCALATION_CAPTION, LENSES } from "@/lib/theory";
import type { QuorumState } from "@/lib/types";
import { formatIn } from "./time";
import { Button, Caption, Card, Chip, H2, H3 } from "./ui";

type Props = { s: QuorumState; d: Decision; update: (p: Partial<QuorumState>) => void };

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export default function Screen5({ s, d, update }: Props) {
  const [copied, setCopied] = useState<"" | "chat" | "link" | "fail">("");
  const [link, setLink] = useState("");
  const trigger = s.escalationTrigger || d.escalationDefault;
  const text = chatCopy(s, d, trigger);
  const ackCount = s.members.filter((m) => s.acks[m.id]).length;
  const da = s.members.find((m) => m.id === s.devilsAdvocateId);

  const toggleAck = (id: string) => {
    const acks = { ...s.acks };
    if (acks[id]) delete acks[id];
    else acks[id] = new Date().toISOString();
    update({ acks });
  };

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}?${SHARE_PARAM}=${encodeState(s)}`;
    setLink(url);
    setCopied((await copy(url)) ? "link" : "fail");
  };

  return (
    <div className="space-y-6">
      <Card className="border-accent">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold uppercase tracking-wider text-accent">Decision record</p>
          <Chip>
            {d.rule} - {d.ruleName}
          </Chip>
        </div>
        <p className="mt-3 text-mute">{s.question}</p>
        <p className="mt-2 text-3xl font-extrabold leading-tight">{d.headline}</p>
        <p className="mt-2 text-lg">{d.reason}</p>

        <dl className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm font-semibold text-mute">Decision condition</dt>
            <dd className="text-lg font-bold">{s.condition ? CONDITIONS[s.condition].name : "not set"}</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-mute">Deadline</dt>
            <dd>{s.deadlineUtc ? formatIn(s.deadlineUtc, "UTC") : "not set"}</dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-mute">Weighted scores (1-5)</dt>
            <dd className="num">
              {d.analysis.totals.map((t) => (
                <div key={t.optionId}>
                  {t.name}: <b>{t.total === null ? "not scored" : t.total.toFixed(2)}</b>
                </div>
              ))}
            </dd>
          </div>
          <div>
            <dt className="text-sm font-semibold text-mute">Expected value</dt>
            <dd>{d.evLine}</dd>
          </div>
        </dl>

        <H3>
          <span className="mt-5 block">The four lenses</span>
        </H3>
        <ul className="space-y-1">
          {LENSES.map((l) => (
            <li key={l.id}>
              <span className="font-semibold">{l.name}:</span> {s.lenses[l.id] || <span className="text-dim">not answered</span>}
            </li>
          ))}
        </ul>

        <H3>
          <span className="mt-5 block">Devil&apos;s advocate{da ? ` - ${da.name}` : ""}</span>
        </H3>
        <blockquote className="whitespace-pre-wrap rounded-lg bg-panel2 p-3">
          {s.daSubmitted ? s.daCase : <span className="text-dim">not filed</span>}
        </blockquote>

        <div className="mt-5 rounded-lg border border-line p-4">
          <p className="text-sm font-bold uppercase tracking-wider text-accent">What we will NOT do yet</p>
          <p className="text-lg font-bold">{d.doNotYet}</p>
        </div>
        <div className="mt-3 rounded-lg border border-line p-4">
          <p className="text-sm font-bold uppercase tracking-wider text-accent">Escalation trigger</p>
          <p className="text-lg font-bold">{trigger}</p>
          <p className="text-sm text-mute">{ESCALATION_CAPTION}</p>
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <H2>Acknowledged by</H2>
          <span className={`num text-xl font-extrabold ${ackCount === s.members.length ? "text-accent" : ""}`}>
            {ackCount} of {s.members.length} acknowledged
          </span>
        </div>
        <ul className="space-y-2">
          {s.members.map((m) => (
            <li key={m.id}>
              <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg bg-panel2 px-3 py-2">
                <input type="checkbox" className="h-6 w-6 accent-[#f6b73c]" checked={!!s.acks[m.id]} onChange={() => toggleAck(m.id)} />
                <span className="flex-1 font-semibold">
                  {m.name} <span className="font-normal text-mute">({m.country})</span>
                </span>
                <span className="num text-sm text-mute">{s.acks[m.id] ? formatIn(s.acks[m.id], m.timezone) : "not yet"}</span>
              </label>
            </li>
          ))}
        </ul>
        <Caption>{ACK_CAPTION}</Caption>
      </Card>

      <Card>
        <H2>Copy for the group chat</H2>
        <pre className="num whitespace-pre-wrap rounded-lg bg-bg p-3 font-sans text-[15px]">{text}</pre>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="num text-sm text-mute">
            {text.length} / {CHAT_COPY_MAX_CHARS} characters
          </span>
          <Button onClick={async () => setCopied((await copy(text)) ? "chat" : "fail")}>
            {copied === "chat" ? "Copied" : "Copy for the group chat"}
          </Button>
        </div>
        <Caption>{CHAT_COPY_CAPTION}</Caption>
      </Card>

      <Card>
        <H2>Share link</H2>
        <p className="text-mute">The whole decision lives in the link. Nothing is stored on a server.</p>
        <Button variant="outline" className="mt-3" onClick={share}>
          {copied === "link" ? "Link copied" : "Copy share link"}
        </Button>
        {link && <p className="mt-3 break-all rounded-lg bg-bg p-3 text-sm text-mute">{link}</p>}
        {copied === "fail" && <p className="mt-2 text-sm text-accent">Copy was blocked by the browser. Select the text above and copy it.</p>}
      </Card>
    </div>
  );
}
