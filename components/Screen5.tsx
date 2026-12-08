"use client";

import { useState } from "react";
import { evidenceText, names, type Finding } from "@/lib/decision";
import { chatCopy } from "@/lib/record";
import { fmt1 } from "@/lib/scoring";
import { encodeState, SHARE_PARAM } from "@/lib/state";
import { ACK_CAPTION, CHAT_COPY_CAPTION, CHAT_COPY_MAX_CHARS, REVISIT_CAPTION, ROLE_LABEL } from "@/lib/theory";
import type { QuorumState } from "@/lib/types";
import { formatIn, browserZone } from "./time";
import { Button, Caption, Card, Chip, H2 } from "./ui";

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
  const trigger = s.revisitTrigger || f.revisitDefault;
  const text = chatCopy(s, f, trigger);
  const ackCount = s.people.filter((p) => s.acks[p.id]).length;
  const n = names(s);
  const top = f.analysis.top;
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

  return (
    <div className="space-y-6">
      <Card className="border-accent">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-bold uppercase tracking-wider text-accent">Culture clash record</p>
          <Chip>
            {f.rule} - {f.ruleName}
          </Chip>
        </div>
        <p className="mt-2 text-mute">
          {n.A} and {n.B}
        </p>
        <p className="mt-2 text-3xl font-extrabold leading-tight">{f.headline}</p>
        <p className="mt-2 text-lg">{f.reason}</p>
        {f.experiment && (
          <p className="mt-2 rounded-lg bg-panel2 p-3">
            <b>Experiment:</b> {f.experiment.test} {f.experiment.by}
          </p>
        )}
        <dl className="mt-4">
          <Row k="Clash map">
            {f.rule === "R3"
              ? "Not ranked: the largest gap is assumed, not observed."
              : f.analysis.ranked.slice(0, 3).map((x) => (
                  <span key={x.practice.id} className="num block">
                    {x.practice.name}: {Math.round(x.share as number)}%
                  </span>
                ))}
          </Row>
          {top && (
            <Row k={f.rule === "R3" ? "Largest gap (assumed)" : "Top practice, both sides"}>
              <span className="num">
                {top.practice.name}: {n.A} {fmt1(top.meanA)} {"->"} {n.B} {fmt1(top.meanB)}
              </span>
              <span className="block text-sm text-mute">
                1 = {top.practice.low}. 5 = {top.practice.high}.
              </span>
            </Row>
          )}
          <Row k="Leader prediction">{f.verdict}</Row>
          <Row k="Evidence condition">{top ? evidenceText(top) : "not assessed"}</Row>
          <Row k="What will NOT be integrated yet">
            <b>{f.doNotIntegrate}</b>
          </Row>
          <Row k="Revisit trigger">
            <b>{trigger}</b>
            <span className="block text-sm text-mute">{REVISIT_CAPTION}</span>
          </Row>
        </dl>
      </Card>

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
              <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg bg-panel2 px-3 py-2">
                <input type="checkbox" className="h-6 w-6 accent-[#f6b73c]" checked={!!s.acks[p.id]} onChange={() => toggleAck(p.id)} />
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
        <p className="text-mute">The whole merger lives in the link. Nothing is stored on a server.</p>
        <Button variant="outline" className="mt-3" onClick={share}>
          {copied === "link" ? "Link copied" : "Copy share link"}
        </Button>
        {link && <p className="mt-3 break-all rounded-lg bg-bg p-3 text-sm text-mute">{link}</p>}
        {copied === "fail" && <p className="mt-2 text-sm text-accent">Copy was blocked by the browser. Select the text above and copy it.</p>}
      </Card>
    </div>
  );
}
