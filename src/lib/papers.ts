import "server-only";
import chi26 from "@/data/chi26.json";
import type { AuthorEntry, Paper, PaperSummary, Session } from "./types";
import { CHI_YEAR, nameKeyOf, toSummary } from "./types";

type RawPaper = Omit<Paper, "year">;
type RawSession = {
  name: string;
  room: string;
  start: number | null;
  end: number | null;
  chairs: Session["chairs"];
};
type Dataset = { year: number | null; tzOffset?: number; papers: RawPaper[]; sessions?: Record<string, RawSession> };

const data = chi26 as unknown as Dataset;

export const CHI_PAPERS: Paper[] = data.papers.map((p) => ({ ...p, year: CHI_YEAR }));
const byId = new Map(CHI_PAPERS.map((p) => [p.id, p]));

// Pre-normalised search fields so each query is a cheap substring scan.
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "");

const words = (s: string) => new Set(s.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2));

const index = CHI_PAPERS.map((p) => {
  const title = norm(p.title);
  const authors = norm(p.authors.map((a) => `${a.name} ${a.aff}`).join(" | "));
  const session = norm(p.session);
  return {
    paper: p,
    title,
    authors,
    session,
    abstract: norm(p.abstract),
    // Word sets for typo-tolerant matching on the short fields.
    near: [words(title), words(authors), words(session)] as const,
  };
});

export function getChiPaper(id: string): Paper | undefined {
  return byId.get(id);
}

/** Levenshtein distance, giving up once it exceeds `max`. */
function within(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}

function fuzzy(set: Set<string>, t: string) {
  if (t.length < 4) return false;
  const max = t.length >= 8 ? 2 : 1;
  for (const w of set) if (w[0] === t[0] && within(t, w.slice(0, t.length + max), max)) return true;
  return false;
}

/**
 * Forgiving search: any order, any field (title, authors, affiliation, session,
 * abstract), prefixes and small typos. Papers matching every word rank first;
 * if none do, papers missing one word still show.
 */
export function searchChi(query: string, limit = 12): PaperSummary[] {
  const tokens = norm(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (tokens.length === 0) return [];
  const scored: { p: Paper; score: number; hits: number }[] = [];
  for (const row of index) {
    let score = 0;
    let hits = 0;
    for (const t of tokens) {
      let s =
        (row.title.includes(t) ? 6 : 0) +
        (row.authors.includes(t) ? 5 : 0) +
        (row.session.includes(t) ? 2 : 0) +
        (row.abstract.includes(t) ? 1 : 0);
      if (s === 0) {
        const [ti, au, se] = row.near;
        s = (fuzzy(ti, t) ? 4 : 0) + (fuzzy(au, t) ? 3 : 0) + (fuzzy(se, t) ? 1 : 0);
      }
      if (s > 0) hits++;
      score += s;
    }
    if (hits === 0) continue;
    if (row.title.startsWith(tokens[0])) score += 3;
    scored.push({ p: row.paper, score, hits });
  }
  const n = tokens.length;
  const full = scored.filter((s) => s.hits === n);
  const pool = full.length ? full : n >= 2 ? scored.filter((s) => s.hits === n - 1) : [];
  pool.sort((a, b) => b.score - a.score);
  return pool.slice(0, limit).map((s) => toSummary(s.p));
}

/** All CHI papers authored by the given person id. */
export function papersByAuthor(pid: string): Paper[] {
  return CHI_PAPERS.filter((p) => p.authors.some((a) => a.pid === pid));
}

// ── Sessions ───────────────────────────────────────────────────────────────

const RAW_SESSIONS = data.sessions ?? {};
const TZ = (data.tzOffset ?? 0) * 60_000;
const DAY = 86_400_000;
const localDay = (ms: number) => Math.floor((ms + TZ) / DAY);
const FIRST_DAY = Math.min(
  ...Object.values(RAW_SESSIONS)
    .map((s) => s.start)
    .filter((t): t is number => t !== null)
    .map(localDay),
);

function clock(ms: number) {
  const d = new Date(ms + TZ);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

const DATE = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

function toSession(id: string, s: RawSession): Session {
  const on = s.start !== null && Number.isFinite(FIRST_DAY);
  return {
    id,
    name: s.name,
    room: s.room,
    day: on ? localDay(s.start!) - FIRST_DAY + 1 : null,
    date: on ? DATE.format(new Date(s.start! + TZ)) : "",
    time: on ? `${clock(s.start!)}–${s.end ? clock(s.end) : ""}`.replace(/–$/, "") : "",
    start: s.start,
    chairs: s.chairs,
  };
}

export function getSession(id: string | null | undefined): Session | undefined {
  const s = id ? RAW_SESSIONS[id] : undefined;
  return s && id ? toSession(id, s) : undefined;
}

const bySession = new Map<string, Paper[]>();
for (const p of CHI_PAPERS) {
  if (!p.sessionId) continue;
  const list = bySession.get(p.sessionId) ?? [];
  list.push(p);
  bySession.set(p.sessionId, list);
}

export function papersInSession(id: string): Paper[] {
  return bySession.get(id) ?? [];
}

/** Sessions this person chairs. */
export function sessionsChairedBy(pid: string): Session[] {
  return Object.entries(RAW_SESSIONS)
    .filter(([, s]) => s.chairs.some((c) => c.pid === pid))
    .map(([id, s]) => toSession(id, s));
}

// ── Authors (sign-in picker) ───────────────────────────────────────────────

const AUTHORS = new Map<string, AuthorEntry & { key: string }>();
for (const p of CHI_PAPERS) {
  for (const a of p.authors) {
    const cur = AUTHORS.get(a.pid);
    if (cur) {
      cur.papers++;
      if (!cur.aff && a.aff) cur.aff = a.aff;
    } else {
      AUTHORS.set(a.pid, { pid: a.pid, name: a.name, aff: a.aff, papers: 1, key: nameKeyOf(a.name) });
    }
  }
}

export function getAuthor(pid: string): AuthorEntry | undefined {
  const a = AUTHORS.get(pid);
  return a && { pid: a.pid, name: a.name, aff: a.aff, papers: a.papers };
}

/** Authors whose name matches every typed word (each as a word prefix). */
export function searchAuthors(query: string, limit = 8): AuthorEntry[] {
  const tokens = nameKeyOf(query).split(" ").filter(Boolean);
  if (!tokens.length) return [];
  const out: (AuthorEntry & { score: number })[] = [];
  for (const a of AUTHORS.values()) {
    const words = a.key.split(" ");
    if (!tokens.every((t) => words.some((w) => w.startsWith(t)))) continue;
    const score = (words[0].startsWith(tokens[0]) ? 2 : 0) + (a.key === tokens.join(" ") ? 4 : 0) + a.papers * 0.01;
    out.push({ pid: a.pid, name: a.name, aff: a.aff, papers: a.papers, score });
  }
  return out
    .sort((x, y) => y.score - x.score || x.name.localeCompare(y.name))
    .slice(0, limit)
    .map((a) => ({ pid: a.pid, name: a.name, aff: a.aff, papers: a.papers }));
}
