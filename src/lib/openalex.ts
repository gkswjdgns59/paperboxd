import "server-only";
import type { Paper, PaperSummary } from "./types";

// OpenAlex (https://openalex.org) is a free, open index of scholarly works.
// Without a key, all requests from one IP share a tiny daily budget, so set
// OPENALEX_API_KEY (free at https://openalex.org/settings/api) in production.
const BASE = "https://api.openalex.org";
const FIELDS =
  "id,title,display_name,publication_year,doi,authorships,primary_location,abstract_inverted_index,type";

type OAWork = {
  id: string;
  title?: string | null;
  display_name?: string | null;
  publication_year?: number | null;
  doi?: string | null;
  type?: string | null;
  authorships?: {
    author?: { id?: string | null; display_name?: string | null } | null;
    institutions?: { display_name: string; country_code?: string | null }[];
  }[];
  primary_location?: { source?: { display_name?: string | null } | null } | null;
  abstract_inverted_index?: Record<string, number[]> | null;
};

function url(path: string, params: Record<string, string>) {
  const u = new URL(path, BASE);
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v);
  if (process.env.OPENALEX_API_KEY) u.searchParams.set("api_key", process.env.OPENALEX_API_KEY);
  return u.toString();
}

function abstractFrom(inv: OAWork["abstract_inverted_index"]): string {
  if (!inv) return "";
  const words: string[] = [];
  for (const [word, positions] of Object.entries(inv)) {
    for (const pos of positions) words[pos] = word;
  }
  return words.filter(Boolean).join(" ");
}

const shortId = (oaUrl: string) => oaUrl.split("/").pop() ?? oaUrl;

function toPaper(w: OAWork): Paper {
  return {
    id: `oa-${shortId(w.id)}`,
    title: (w.title ?? w.display_name ?? "Untitled").replace(/<[^>]+>/g, ""),
    abstract: abstractFrom(w.abstract_inverted_index),
    doi: w.doi ?? null,
    type: w.type ?? "article",
    session: w.primary_location?.source?.display_name ?? "",
    year: w.publication_year ?? null,
    authors: (w.authorships ?? []).map((a, i) => ({
      // Some OpenAlex authorships have no author id (unresolved names).
      pid: a.author?.id ? `oa-${shortId(a.author.id)}` : `oa-${shortId(w.id)}-a${i}`,
      name: a.author?.display_name ?? "Unknown author",
      aff: a.institutions?.[0]?.display_name ?? "",
      country: a.institutions?.[0]?.country_code ?? "",
    })),
  };
}

const UA = { "User-Agent": "Paperboxd (CHI 2027 Digital Experience prototype)" };
const LIST_FIELDS = "id,title,display_name,publication_year,authorships,primary_location";

async function works(params: Record<string, string>, limit: number): Promise<PaperSummary[]> {
  const res = await fetch(url("/works", { ...params, "per-page": String(limit), select: LIST_FIELDS }), {
    headers: UA,
  });
  if (!res.ok) throw new Error(`OpenAlex ${res.status}`);
  const json = (await res.json()) as { results: OAWork[] };
  return json.results.map((w) => {
    const p = toPaper(w);
    return { id: p.id, title: p.title, authors: p.authors.map((a) => a.name), venue: p.session, year: p.year };
  });
}

// Small per-instance cache: typing produces many repeat queries.
const cache = new Map<string, { at: number; value: PaperSummary[] }>();
const TTL = 15 * 60_000;

// OpenAlex filter values can't contain commas or colons.
const clean = (s: string) => s.replace(/[,:|]/g, " ").replace(/\s+/g, " ").trim();

/**
 * Flexible search: the whole query as keywords, plus "author + topic" splits so
 * "kwak spotify" finds Spotify papers by someone named Kwak.
 */
export async function searchOpenAlex(query: string, limit = 12): Promise<PaperSummary[]> {
  const q = clean(query);
  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value;

  const tokens = q.split(" ").filter((t) => t.length > 1);
  const authorFirst = tokens.length >= 2 ? [tokens[0], tokens.slice(1).join(" ")] : null;
  const authorLast = tokens.length >= 2 ? [tokens[tokens.length - 1], tokens.slice(0, -1).join(" ")] : null;

  const jobs: Promise<PaperSummary[]>[] = [works({ search: q }, limit)];
  if (tokens.length === 1) {
    jobs.push(works({ filter: `raw_author_name.search:${tokens[0]}`, sort: "cited_by_count:desc" }, 6));
  } else {
    for (const split of [authorFirst, authorLast]) {
      if (!split) continue;
      const [who, what] = split;
      jobs.push(works({ filter: `raw_author_name.search:${who},title_and_abstract.search:${what}` }, 6));
    }
  }

  const settled = await Promise.allSettled(jobs);
  const lists = settled.map((r) => (r.status === "fulfilled" ? r.value : []));
  if (settled.every((r) => r.status === "rejected")) throw (settled[0] as PromiseRejectedResult).reason;

  // Author+topic matches satisfy both halves of the query, so they lead.
  const [keyword, ...byAuthor] = lists;
  const ordered = tokens.length === 1 ? interleave(keyword, byAuthor[0] ?? []) : [...byAuthor.flat(), ...keyword];
  const seen = new Set<string>();
  const value = ordered.filter((p) => !seen.has(p.id) && seen.add(p.id)).slice(0, limit);

  cache.set(key, { at: Date.now(), value });
  if (cache.size > 500) cache.delete(cache.keys().next().value!);
  return value;
}

function interleave<T>(a: T[], b: T[]) {
  const out: T[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i]) out.push(a[i]);
    if (b[i]) out.push(b[i]);
  }
  return out;
}

export async function getOpenAlexPaper(id: string): Promise<Paper | undefined> {
  const work = id.replace(/^oa-/, "");
  if (!/^W\d+$/.test(work)) return undefined;
  const res = await fetch(url(`/works/${work}`, { select: FIELDS }), {
    headers: UA,
    next: { revalidate: 60 * 60 * 24 },
  });
  if (!res.ok) return undefined;
  return toPaper((await res.json()) as OAWork);
}
