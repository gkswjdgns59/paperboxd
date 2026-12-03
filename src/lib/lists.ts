import "server-only";
import { env } from "./posters";
import { nameKeyOf, type PaperSummary, type Source } from "./types";

export type PublicList = {
  id: string;
  name: string;
  affiliation: string | null;
  source: Source;
  papers: PaperSummary[];
  updated_at: string;
};

export type PopularPaper = { paper: PaperSummary; picks: number };

const COLS = "id,name,affiliation,source,papers,updated_at";

/** Lower-case, accent-free, letters only — used to match list owners to paper authors. */
export const nameKey = nameKeyOf;

async function rest<T>(path: string): Promise<T | null> {
  const { url, key } = env();
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/rest/v1/${path}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      cache: "no-store",
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export async function getList(id: string) {
  if (!/^[a-z0-9]{8}$/.test(id)) return null;
  const rows = await rest<PublicList[]>(`lists?id=eq.${id}&select=${COLS}`);
  return rows?.[0] ?? null;
}

/** Recent public lists, optionally filtered by name or affiliation. */
export async function recentLists(limit = 24, q = "") {
  const term = q.replace(/[^\p{L}\p{N}\s.'-]/gu, "").trim().slice(0, 60);
  const filter = term
    ? `&or=(name.ilike.${encodeURIComponent(`*${term}*`)},affiliation.ilike.${encodeURIComponent(`*${term}*`)})`
    : "";
  return (await rest<PublicList[]>(`lists?select=${COLS}${filter}&order=updated_at.desc&limit=${limit}`)) ?? [];
}

export async function popularPapers(limit = 50) {
  const rows = await rest<{ paper: PaperSummary; picks: number }[]>(
    `popular_papers?select=paper,picks&order=picks.desc,last_picked.desc&limit=${limit}`,
  );
  return rows ?? [];
}

/** For a paper's authors: which of them have a public Favorite Four (by name). */
export async function listsForNames(names: string[]) {
  const keys = [...new Set(names.map(nameKey).filter(Boolean))];
  const out = new Map<string, string>();
  if (!keys.length) return out;
  const inList = keys.map((k) => `"${k.replace(/"/g, "")}"`).join(",");
  const rows = await rest<{ id: string; name_key: string }[]>(
    `lists?select=id,name_key&name_key=in.(${encodeURIComponent(inList)})&order=updated_at.desc`,
  );
  for (const r of rows ?? []) if (!out.has(r.name_key)) out.set(r.name_key, r.id);
  return out;
}
