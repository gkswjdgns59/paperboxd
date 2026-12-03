"use client";

import { useCallback, useEffect, useState } from "react";
import type { PaperSummary, Source } from "./types";

// Each person keeps two Favorite Fours — one for CHI '27, one for All papers —
// in this browser (localStorage), keyed by their sign-in name. Switching the
// collection switches lists; nothing is lost.

export type Slots = [PaperSummary | null, PaperSummary | null, PaperSummary | null, PaperSummary | null];

/** The list currently on screen. */
export type Draft = { source: Source; slots: Slots };

type Stored = { source: Source; lists: Record<Source, Slots> };

const EMPTY_SLOTS: Slots = [null, null, null, null];
const EMPTY: Stored = { source: "chi", lists: { chi: EMPTY_SLOTS, all: EMPTY_SLOTS } };
const V1 = "paperboxd:draft:v1";
const keyFor = (who: string) => `paperboxd:draft:v2:${who || "guest"}`;

const slotsOf = (v: unknown): Slots =>
  Array.isArray(v) && v.length === 4 ? (v as Slots) : EMPTY_SLOTS;

function parse(raw: string | null): Stored | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Partial<Stored>;
    return {
      source: d.source === "all" ? "all" : "chi",
      lists: { chi: slotsOf(d.lists?.chi), all: slotsOf(d.lists?.all) },
    };
  } catch {
    return null;
  }
}

/** One-time migration from the single-list draft. */
function fromV1(): Stored | null {
  try {
    const raw = localStorage.getItem(V1);
    if (!raw) return null;
    const d = JSON.parse(raw) as { source?: Source; slots?: Slots };
    const source: Source = d.source === "all" ? "all" : "chi";
    return { source, lists: { ...EMPTY.lists, [source]: slotsOf(d.slots) } };
  } catch {
    return null;
  }
}

/**
 * Before lists were split, switching collection kept the same four papers, so a
 * CHI '27 list can hold All-papers picks. Move those to the All papers list.
 */
function tidy(s: Stored): Stored {
  const stray = s.lists.chi.filter((p): p is PaperSummary => !!p && !p.id.startsWith("chi"));
  if (!stray.length) return s;
  const chi = s.lists.chi.map((p) => (p && !p.id.startsWith("chi") ? null : p)) as Slots;
  const all = [...s.lists.all] as Slots;
  for (const p of stray) {
    if (all.some((x) => x?.id === p.id)) continue;
    const free = all.indexOf(null);
    if (free >= 0) all[free] = p;
  }
  return { ...s, lists: { chi, all } };
}

function read(who: string): Stored {
  return tidy(readRaw(who));
}

function readRaw(who: string): Stored {
  try {
    return (
      parse(localStorage.getItem(keyFor(who))) ??
      // A first sign-in inherits what was built before signing in.
      (who ? parse(localStorage.getItem(keyFor(""))) : null) ??
      fromV1() ??
      EMPTY
    );
  } catch {
    return EMPTY;
  }
}

/** `who` is the signed-in person's name key ("" when signed out). */
export function useDraft(who: string) {
  const [stored, setStored] = useState<Stored>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from storage after mount
    setStored(read(who));
    setReady(true);
  }, [who]);

  const save = useCallback(
    (fn: (s: Stored) => Stored) => {
      setStored((prev) => {
        const next = fn(prev);
        try {
          localStorage.setItem(keyFor(who), JSON.stringify(next));
        } catch {
          /* storage may be unavailable (private mode) — keep in memory */
        }
        return next;
      });
    },
    [who],
  );

  /** Edit the list on screen. */
  const update = useCallback(
    (fn: (d: Draft) => Draft) =>
      save((s) => {
        const next = fn({ source: s.source, slots: s.lists[s.source] });
        return { ...s, lists: { ...s.lists, [s.source]: next.slots } };
      }),
    [save],
  );

  /** Show the other collection's list. */
  const setSource = useCallback((source: Source) => save((s) => ({ ...s, source })), [save]);

  const draft: Draft = { source: stored.source, slots: stored.lists[stored.source] };
  return { draft, ready, update, setSource };
}

/** Public, login-free share URL that encodes the four paper ids. */
export function shareUrl(origin: string, draft: Draft, name?: string) {
  const u = new URL("/f", origin);
  u.searchParams.set("p", draft.slots.map((s) => s?.id ?? "").join(","));
  if (name?.trim()) u.searchParams.set("n", name.trim().slice(0, 40));
  u.searchParams.set("t", draft.source);
  return u.toString();
}

/** Replace this browser's lists for `who` with the ones saved on the server (another device's). */
export function importServerLists(who: string, lists: { source: Source; papers: PaperSummary[] }[]) {
  try {
    const cur = readRaw(who);
    const next: Stored = { ...cur, lists: { ...cur.lists } };
    for (const l of lists) {
      const slots = [0, 1, 2, 3].map((i) => l.papers[i] ?? null) as Slots;
      next.lists[l.source] = slots;
    }
    if (lists[0]) next.source = lists.some((l) => l.source === "chi") ? "chi" : lists[0].source;
    localStorage.setItem(keyFor(who), JSON.stringify(next));
  } catch {
    /* ignore */
  }
}
