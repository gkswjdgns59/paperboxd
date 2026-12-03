export type Source = "chi" | "all";

/** CHI 2026 programme data stands in for CHI 2027 until the April 2027 feed. */
export const CHI_YEAR = 2027;

export type Author = {
  /** Stable id within its source, e.g. "chi26-216917" or "oa-A5078687182". */
  pid: string;
  name: string;
  aff: string;
  country: string;
};

export type Paper = {
  /** "chi26-<contentId>" for CHI programme papers, "oa-W…" for OpenAlex works. */
  id: string;
  title: string;
  abstract: string;
  doi: string | null;
  type: string;
  /** CHI session name, or the venue for OpenAlex works. */
  session: string;
  /** CHI programme session id ("chi26-s…"), when the paper is in the programme. */
  sessionId?: string | null;
  year: number | null;
  authors: Author[];
};

export type Session = {
  id: string;
  name: string;
  room: string;
  /** Conference day (1-based), date ("Thu 16 Apr") and time ("10:45–12:15") in the venue's local time; null when unscheduled. */
  day: number | null;
  date: string;
  time: string;
  start: number | null;
  chairs: { pid: string; name: string; aff: string }[];
};

/** One CHI author, as offered in the sign-in picker. */
export type AuthorEntry = { pid: string; name: string; aff: string; papers: number };

/** Light-weight version kept in the browser (search results, saved slots). */
export type PaperSummary = {
  id: string;
  title: string;
  authors: string[];
  venue: string;
  year: number | null;
};

export function toSummary(p: Paper): PaperSummary {
  return {
    id: p.id,
    title: p.title,
    authors: p.authors.map((a) => a.name),
    venue: p.session,
    year: p.year,
  };
}

export function isChiId(id: string) {
  return id.startsWith("chi");
}

export function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? "";
}

export const SOURCE_LABEL: Record<Source, string> = { chi: "CHI ’27", all: "All papers" };

/** Stable key for a person's name (case, accents and punctuation ignored). */
export function nameKeyOf(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[øœæßłđþ]/g, (c) => ({ ø: "o", œ: "oe", æ: "ae", ß: "ss", ł: "l", đ: "d", þ: "th" })[c] ?? c)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

/** Accepts "linkedin.com/in/jane-doe", a full URL or just "jane-doe". Null when empty, false when invalid. */
export function normaliseLinkedIn(v: unknown): string | null | false {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s) return null;
  const m =
    s.match(/^(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([A-Za-z0-9_%-]{2,100})\/?(?:[?#].*)?$/i) ??
    s.match(/^([A-Za-z0-9_-]{2,100})$/);
  return m ? `https://www.linkedin.com/in/${m[1]}` : false;
}
