"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-xl border border-line bg-panel p-4 sm:p-6 ${className}`}>{children}</section>;
}

export function H2({ children, tag }: { children: ReactNode; tag?: string }) {
  return (
    <h2 className="mb-3 flex flex-wrap items-baseline gap-x-3 text-2xl font-bold tracking-tight sm:text-3xl">
      {tag && <span className="text-base font-semibold text-accent">{tag}</span>}
      <span>{children}</span>
    </h2>
  );
}

export function H3({ children }: { children: ReactNode }) {
  return <h3 className="mb-2 text-lg font-semibold sm:text-xl">{children}</h3>;
}

/** Theory caption. Text always comes from lib/theory.ts. */
export function Caption({ children, model }: { children: ReactNode; model?: string }) {
  return (
    <p className="mt-3 border-l-4 border-accent pl-3 text-[15px] text-mute">
      {model && <span className="mr-1 font-semibold text-ink">{model}.</span>}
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
      ? "border border-line bg-panel2 text-ink hover:border-mute disabled:text-dim"
      : "text-mute hover:text-ink disabled:text-dim";
  return (
    <button
      {...p}
      className={`min-h-12 rounded-lg px-5 py-3 text-base font-semibold transition disabled:cursor-not-allowed ${v} ${className}`}
    />
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-semibold text-mute">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-dim">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "w-full rounded-lg border border-line bg-bg px-3 py-3 text-ink placeholder:text-dim focus:border-accent focus:outline-none disabled:opacity-50";

export function Chip({ children, tone = "accent" }: { children: ReactNode; tone?: "accent" | "mute" }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
        tone === "accent" ? "bg-accent text-accentink" : "border border-line text-mute"
      }`}
    >
      {children}
    </span>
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
      <p className="mb-1 text-sm font-bold uppercase tracking-wider text-mute">{label}</p>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((v) => {
          const on = value === v;
          return (
            <button
              key={v}
              role="radio"
              aria-checked={on}
              onClick={() => onChange(v)}
              className={`num min-h-12 rounded-lg text-xl font-bold ${on ? "bg-accent text-accentink" : "border border-line bg-panel2 text-ink hover:border-mute"}`}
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
