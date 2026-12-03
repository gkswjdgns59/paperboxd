"use client";

import { useSyncExternalStore } from "react";
import type { Source } from "./types";

// This browser's published lists — one per collection — and the secret edit
// token. The token never leaves this device except to authorise edits.

export type MyList = { id: string | null; token: string; isPublic: boolean };
type Stored = { token: string } & Record<Source, { id: string | null; isPublic: boolean }>;

const TOKEN_KEY = "paperboxd:list-token";
const V1 = "paperboxd:list:v1";
const keyFor = (who: string) => `paperboxd:list:v2:${who || "guest"}`;
const listeners = new Set<() => void>();
const cache = new Map<string, MyList>();

function newToken() {
  const b = crypto.getRandomValues(new Uint8Array(24));
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

/** This browser's secret edit token (lists and profile). */
export function browserToken(): string {
  return token();
}

/** Signing out: this browser gets a fresh token, so the old one is useless even if copied. */
export function resetBrowserToken() {
  try {
    localStorage.setItem(TOKEN_KEY, newToken());
    localStorage.removeItem(V1);
  } catch {
    /* ignore */
  }
  cache.clear();
  listeners.forEach((l) => l());
}

function token(): string {
  try {
    let t = localStorage.getItem(TOKEN_KEY);
    if (!t) {
      const v1 = JSON.parse(localStorage.getItem(V1) ?? "null") as { token?: string } | null;
      t = v1?.token && v1.token.length >= 32 ? v1.token : newToken();
      localStorage.setItem(TOKEN_KEY, t);
    }
    return t;
  } catch {
    return newToken();
  }
}

function load(who: string): Stored {
  const base: Stored = { token: token(), chi: { id: null, isPublic: true }, all: { id: null, isPublic: true } };
  try {
    const raw = localStorage.getItem(keyFor(who));
    if (raw) {
      const s = JSON.parse(raw) as Partial<Stored>;
      return { ...base, chi: { ...base.chi, ...s.chi }, all: { ...base.all, ...s.all } };
    }
    // Migrate the single published list to the collection it was saved from.
    const v1 = JSON.parse(localStorage.getItem(V1) ?? "null") as { id?: string; isPublic?: boolean } | null;
    const d1 = JSON.parse(localStorage.getItem("paperboxd:draft:v1") ?? "null") as { source?: Source } | null;
    if (v1?.id) {
      const src: Source = d1?.source === "all" ? "all" : "chi";
      base[src] = { id: v1.id, isPublic: v1.isPublic !== false };
    }
  } catch {
    /* ignore */
  }
  return base;
}

function view(who: string, source: Source): MyList {
  const k = `${who}|${source}`;
  let v = cache.get(k);
  if (!v) {
    const s = load(who);
    v = { id: s[source].id, token: s.token, isPublic: s[source].isPublic };
    cache.set(k, v);
  }
  return v;
}

export function setMyList(who: string, source: Source, patch: Partial<Omit<MyList, "token">>) {
  const s = load(who);
  s[source] = { ...s[source], ...patch };
  try {
    localStorage.setItem(keyFor(who), JSON.stringify({ chi: s.chi, all: s.all }));
  } catch {
    /* ignore */
  }
  cache.delete(`${who}|${source}`);
  listeners.forEach((l) => l());
}

/** Current value outside React (e.g. inside a timer). */
export function getMyList(who: string, source: Source) {
  return view(who, source);
}

const SERVER: MyList = { id: null, token: "", isPublic: true };

export function useMyList(who: string, source: Source) {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => view(who, source),
    () => SERVER,
  );
}

/** True when this browser owns the list with this id (any collection, any sign-in). */
export function ownsList(id: string) {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k?.startsWith("paperboxd:list:v")) continue;
      const s = JSON.parse(localStorage.getItem(k) ?? "{}") as Record<string, unknown>;
      if (s.id === id) return true;
      for (const src of ["chi", "all"]) if ((s[src] as { id?: string } | undefined)?.id === id) return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}
