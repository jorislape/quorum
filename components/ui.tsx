"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

/** A ruled section of the brief. */
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`border border-line bg-panel p-4 sm:p-6 ${className}`}>{children}</section>;
}

const NUM: Record<string, string> = { a: "01", b: "02", c: "03", d: "04", e: "05" };

export function H2({ children, tag }: { children: ReactNode; tag?: string }) {
  return (
    <div className="mb-4 border-b border-line pb-3">
      {tag && <p className="kicker mb-1 text-dim">{NUM[tag] ?? tag}</p>}
      <h2 className="display text-[28px] sm:text-[34px]">{children}</h2>
    </div>
  );
}

export function H3({ children }: { children: ReactNode }) {
  return <h3 className="display mb-2 text-2xl">{children}</h3>;
}

/** Theory caption. Text always comes from lib/theory.ts. */
export function Caption({ children, model }: { children: ReactNode; model?: string }) {
  return (
    <p className="mt-4 border-l-2 border-accent pl-3 text-[15px] leading-relaxed text-mute">
      {model && <span className="kicker mr-2 text-ink">{model}</span>}
      {children}
    </p>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "outline" };
export function Button({ variant = "primary", className = "", ...p }: BtnProps) {
  const v =
    variant === "primary"
      ? "bg-accent text-accentink hover:brightness-110 disabled:bg-panel2 disabled:text-dim"
      : variant === "outline"
      ? "border border-ink bg-transparent text-ink hover:bg-ink hover:text-bg disabled:border-line disabled:text-dim"
      : "text-mute underline-offset-4 hover:text-ink hover:underline disabled:text-dim";
  return <button {...p} className={`min-h-12 px-5 py-3 text-base font-semibold transition disabled:cursor-not-allowed ${v} ${className}`} />;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="block">
      <span className="kicker mb-1 block text-dim">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-dim">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full border border-line bg-white px-3 py-3 text-ink placeholder:text-dim focus:border-ink focus:outline-none disabled:opacity-50";

export function Chip({ children }: { children: ReactNode; tone?: "accent" | "mute" }) {
  return <span className="kicker inline-flex items-center border border-ink px-2 py-1 text-ink">{children}</span>;
}

/** The company marker, identical in every chart and legend. */
export function Marker({ side, className = "" }: { side: "A" | "B"; className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block h-3 w-3 shrink-0 rounded-full align-[-1px] ${side === "A" ? "bg-markA" : "bg-markB"} ${className}`}
    />
  );
}

export function Blocked({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <ul className="mt-3 space-y-1 text-sm text-mute">
      {items.map((x) => (
        <li key={x}>- {x}</li>
      ))}
    </ul>
  );
}

/** A 1-5 row of big tap targets with both ends named. */
export function ScaleRow({
  label,
  value,
  onChange,
  low,
  high,
}: {
  label: string;
  value?: number;
  onChange: (v: number) => void;
  low: string;
  high: string;
}) {
  return (
    <div>
      <p className="kicker mb-1 text-dim">{label}</p>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((v) => {
          const on = value === v;
          return (
            <button
              key={v}
              role="radio"
              aria-checked={on}
              onClick={() => onChange(v)}
              className={`stat min-h-12 text-xl ${on ? "bg-ink text-bg" : "border border-line bg-white text-ink hover:border-ink"}`}
            >
              {v}
            </button>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between gap-3 text-sm text-mute">
        <span>1 = {low}</span>
        <span className="text-right">5 = {high}</span>
      </div>
    </div>
  );
}
