// State helpers: defaults, localStorage, and the base64 share link. No server, no keys.

import type { QuorumState } from "./types";

export const STORAGE_KEY = "quorum.v1";
export const SHARE_PARAM = "d";

export const emptyState = (): QuorumState => ({
  v: 1,
  step: 0,
  programmed: { rule: "", owner: "" },
  question: "",
  members: [],
  lenses: { structural: "", human: "", political: "", symbolic: "" },
  options: [],
  criteria: [],
  criteriaLocked: false,
  scores: {},
  risk: {},
  submitted: [],
  scoringIndex: 0,
  revealed: false,
  daCase: "",
  daSubmitted: false,
  escalationTrigger: "",
  acks: {},
});

export const uid = () => Math.random().toString(36).slice(2, 9);

export function encodeState(s: QuorumState): string {
  const bytes = new TextEncoder().encode(JSON.stringify(s));
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeState(code: string): QuorumState | null {
  try {
    const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
    const bin = atob(b64 + "===".slice((b64.length + 3) % 4));
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const parsed = JSON.parse(new TextDecoder().decode(bytes));
    if (parsed && parsed.v === 1) return { ...emptyState(), ...parsed };
  } catch {
    /* invalid link */
  }
  return null;
}

export function loadLocal(): QuorumState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.v === 1 ? { ...emptyState(), ...parsed } : null;
  } catch {
    return null;
  }
}

export function saveLocal(s: QuorumState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable: state stays in memory */
  }
}

export function clearLocal() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
