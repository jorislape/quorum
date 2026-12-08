"use client";

import { useState } from "react";
import { names, type Finding } from "@/lib/decision";
import { chatCopy, hasOwner, nextStep } from "@/lib/record";
import { encodeState, SHARE_PARAM } from "@/lib/state";
import { ACK_CAPTION, CHAT_COPY_CAPTION, CHAT_COPY_MAX_CHARS, OWNER_REQUIRED, OWNER_REQUIRED_RECORD, REVISIT_CAPTION, ROLE_LABEL } from "@/lib/theory";
import type { QuorumState } from "@/lib/types";
import { browserZone, formatIn } from "./time";
import { Button, Caption, Card, H2 } from "./ui";
import { Reveal } from "./motion";

type Props = { s: QuorumState; f: Finding; update: (p: Partial<QuorumState>) => void };

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line py-3">
      <dt className="text-sm font-bold uppercase tracking-wider text-mute">{k}</dt>
      <dd className="mt-1 text-lg">{children}</dd>
    </div>
  );
}

export default function Screen5({ s, f, update }: Props) {
  const [copied, setCopied] = useState<"" | "chat" | "link" | "fail">("");
  const [link, setLink] = useState("");
  const text = chatCopy(s, f);
  const step = nextStep(s, f);
  const ackCount = s.people.filter((p) => s.acks[p.id]).length;
  const n = names(s);
  const c = f.clash;
  const tz = browserZone();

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

  // Gate: no owner, no final record. Nothing below (acknowledgements, chat copy, share link) renders.
  if (!hasOwner(s))
    return (
      <div className="space-y-6">
        <Card className="border-2 border-accent">
          <p className="text-sm font-bold uppercase tracking-wider text-accent">Record not final</p>
          <p id="owner-gate-msg" role="alert" className="mt-2 display text-3xl leading-tight">
            {OWNER_REQUIRED}
          </p>
          <p className="mt-2 text-lg text-mute">{OWNER_REQUIRED_RECORD}</p>
          <p className="mt-4 bg-panel2 p-3">
            <span className="font-semibold">Next step: </span>
            {step.action}
          </p>
          <label className="mt-4 block">
            <span className="mb-1 block text-sm font-semibold text-mute">Owner (required)</span>
            <select
              id="owner-gate"
              autoFocus
              aria-describedby="owner-gate-msg"
              className="w-full border-2 border-accent bg-bg px-3 py-3 text-lg text-ink focus:outline-none"
              value=""
              onChange={(e) => e.target.value && update({ nextOwnerId: e.target.value })}
            >
              <option value="">Choose an owner</option>
              {s.people.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({n[p.side]})
                </option>
              ))}
            </select>
          </label>
          <Button variant="ghost" className="mt-3 px-0" onClick={() => update({ step: 4 })}>
            Back to the read to edit the next step
          </Button>
        </Card>
      </div>
    );

  return (
    <div className="space-y-6">
      <Reveal>
      <Card className="border-accent">
        <p className="text-sm font-bold uppercase tracking-wider text-accent">Culture clash record - {f.title}</p>
        <p className="mt-2 text-mute">
          {n.A} and {n.B}
        </p>
        <p className="mt-2 display text-3xl leading-tight">{f.headline}</p>
        <p className="mt-2 text-lg">{f.reason}</p>
        <dl className="mt-4">
          {!f.analysis.top && f.rule === "R2" ? (
            <Row k="Clash map">No differences detected in the scores.</Row>
          ) : c ? (
            <Row k="Clash map">
              <b>{c.headline}</b>
              {c.sides?.map((x) => (
                <span key={x.side} className="num block">
                  {x.company}: {x.mean.toFixed(1)}, {x.lean}.
                </span>
              ))}
              <span className="num block">{c.shareLine}</span>
            </Row>
          ) : (
            f.experiment && (
              <Row k="Ranking withheld - hypothesis">
                {f.experiment.hypothesis}
                <span className="block text-sm text-mute">{f.experiment.success}</span>
              </Row>
            )
          )}
          <Row k="Leader predictions">{f.verdict.text}</Row>
          {c && <Row k="Evidence condition">{c.evidencePhrase}</Row>}
          <Row k={f.rule === "R3" ? "Next step: the experiment" : "Next step: a pilot"}>
            <b>{step.action}</b>
            <span className="block">Owner: {step.owner}.</span>
            <span className="block">Review: {step.review}</span>
            <span className="block text-sm text-mute">{REVISIT_CAPTION}</span>
          </Row>
          <Row k="What will NOT be integrated yet">
            <b>{f.doNotIntegrate}</b>
          </Row>
        </dl>
        <Button variant="ghost" className="mt-2 px-0 text-sm" onClick={() => update({ step: 4 })}>
          Edit the next step on the read
        </Button>
      </Card>
      </Reveal>

      <Reveal>
      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <H2>Acknowledged by</H2>
          <span className={`num text-xl font-extrabold ${ackCount === s.people.length ? "text-accent" : ""}`}>
            {ackCount} of {s.people.length} acknowledged
          </span>
        </div>
        <ul className="space-y-2">
          {s.people.map((p) => (
            <li key={p.id}>
              <label className="flex min-h-12 cursor-pointer items-center gap-3 bg-panel2 px-3 py-2">
                <input type="checkbox" className="h-6 w-6 accent-[#c2361b]" checked={!!s.acks[p.id]} onChange={() => toggleAck(p.id)} />
                <span className="flex-1 font-semibold">
                  {p.name}{" "}
                  <span className="font-normal text-mute">
                    ({n[p.side]}, {ROLE_LABEL[p.role]})
                  </span>
                </span>
                <span className="num text-sm text-mute">{s.acks[p.id] ? formatIn(s.acks[p.id], tz) : "not yet"}</span>
              </label>
            </li>
          ))}
        </ul>
        <Caption>{ACK_CAPTION}</Caption>
      </Card>
      </Reveal>

      <Reveal>
      <Card>
        <H2>Copy for the group chat</H2>
        <pre id="chat-copy" className="num whitespace-pre-wrap bg-bg p-3 font-sans text-[15px]">
          {text}
        </pre>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <span className="num text-sm text-mute">
            {text.length} / {CHAT_COPY_MAX_CHARS} characters
          </span>
          <Button onClick={async () => setCopied((await copy(text)) ? "chat" : "fail")}>{copied === "chat" ? "Copied" : "Copy for the group chat"}</Button>
        </div>
        <Caption>{CHAT_COPY_CAPTION}</Caption>
      </Card>
      </Reveal>

      <Reveal>
      <Card>
        <H2>Share link</H2>
        <p className="text-mute">The whole merger lives in the link. Nothing is stored on a server.</p>
        <Button variant="outline" className="mt-3" onClick={share}>
          {copied === "link" ? "Link copied" : "Copy share link"}
        </Button>
        {link && <p className="mt-3 break-all bg-bg p-3 text-sm text-mute">{link}</p>}
        {copied === "fail" && <p className="mt-2 text-sm text-accent">Copy was blocked by the browser. Select the text above and copy it.</p>}
      </Card>
      </Reveal>
    </div>
  );
}
