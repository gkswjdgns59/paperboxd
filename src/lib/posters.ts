import "server-only";

export type PosterInfo =
  | { status: "none" | "generating" | "failed" | "limited" }
  | {
      status: "ready";
      url: string;
      alt: string;
      genre: string | null;
      filmTitle: string | null;
      tagline: string | null;
      logline: string | null;
      synopsis: string | null;
    };

type Row = {
  status: "generating" | "ready" | "failed";
  image_path: string | null;
  alt_text: string | null;
  genre: string | null;
  film_title: string | null;
  tagline: string | null;
  logline: string | null;
  synopsis: string | null;
  updated_at: string;
};

function origin(u: string | undefined) {
  try {
    return u ? new URL(u.trim()).origin : undefined; // tolerate a pasted ".../rest/v1/" URL
  } catch {
    return undefined;
  }
}

export const env = () => ({
  url: origin(process.env.NEXT_PUBLIC_SUPABASE_URL),
  key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim(),
});

export async function readPoster(paperId: string): Promise<PosterInfo> {
  const { url: URL_, key: KEY } = env();
  if (!URL_ || !KEY) return { status: "none" };
  const res = await fetch(
    `${URL_}/rest/v1/posters?paper_id=eq.${encodeURIComponent(paperId)}&select=${SELECT}`,
    { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, cache: "no-store" },
  );
  if (!res.ok) return { status: "none" };
  const rows = (await res.json()) as Row[];
  return toInfo(rows[0], URL_);
}

const SELECT = "paper_id,status,image_path,alt_text,genre,film_title,tagline,logline,synopsis,updated_at";

/** Many posters in one request (lists, rankings). Missing ids map to "none". */
export async function readPosters(ids: string[]): Promise<Record<string, PosterInfo>> {
  const { url: URL_, key: KEY } = env();
  const out: Record<string, PosterInfo> = {};
  const unique = [...new Set(ids)].filter((i) => /^(chi\d{2}-\d+|oa-W\d+)$/.test(i));
  for (const i of unique) out[i] = { status: "none" };
  if (!URL_ || !KEY || !unique.length) return out;
  const res = await fetch(`${URL_}/rest/v1/posters?paper_id=in.(${unique.join(",")})&select=${SELECT}`, {
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}` },
    cache: "no-store",
  });
  if (!res.ok) return out;
  for (const r of (await res.json()) as (Row & { paper_id: string })[]) out[r.paper_id] = toInfo(r, URL_);
  return out;
}

/** Ids of the most recently finished film posters. */
export async function recentPosterIds(limit = 10): Promise<string[]> {
  const { url: URL_, key: KEY } = env();
  if (!URL_ || !KEY) return [];
  const res = await fetch(
    `${URL_}/rest/v1/posters?status=eq.ready&select=paper_id&order=updated_at.desc&limit=${limit}`,
    { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` }, cache: "no-store" },
  ).catch(() => null);
  if (!res?.ok) return [];
  return ((await res.json()) as { paper_id: string }[]).map((r) => r.paper_id);
}

function toInfo(r: Row | undefined, URL_: string): PosterInfo {
  if (!r) return { status: "none" };
  if (r.status !== "ready" || !r.image_path) {
    // A generation that never finished is treated as failed so it can be retried.
    const stale = Date.now() - new Date(r.updated_at).getTime() > 5 * 60_000;
    return { status: r.status === "generating" && !stale ? "generating" : "failed" };
  }
  return {
    status: "ready",
    url: `${URL_}/storage/v1/object/public/posters/${encodeURIComponent(r.image_path)}?v=${new Date(r.updated_at).getTime()}`,
    alt: r.alt_text ?? "Film poster",
    genre: r.genre,
    filmTitle: r.film_title,
    tagline: r.tagline,
    logline: r.logline,
    synopsis: r.synopsis,
  };
}

/** Ask the Edge Function to make a poster. The paper data comes from our own lookup, never the client. */
export async function requestPoster(paper: {
  id: string;
  title: string;
  abstract: string;
  authors: string[];
  venue: string;
  year: number | null;
}): Promise<PosterInfo> {
  const secret = process.env.POSTER_SECRET?.trim();
  const { url: URL_ } = env();
  if (!URL_ || !secret) return { status: "none" };
  const res = await fetch(`${URL_}/functions/v1/generate-poster`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-poster-secret": secret },
    body: JSON.stringify(paper),
  });
  if (res.status === 429) return { status: "limited" };
  if (!res.ok) return { status: "failed" };
  // The function answers right away and keeps painting in the background.
  return { status: "generating" };
}
