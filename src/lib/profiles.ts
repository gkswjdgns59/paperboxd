import "server-only";
import { env } from "./posters";
import { nameKeyOf, type PaperSummary, type Source } from "./types";

/** A public profile as anyone may see it. */
export type PublicProfile = {
  id: string;
  name: string;
  affiliation: string | null;
  author_pid: string | null;
  linkedin: string | null;
  avatarUrl: string | null;
};

type Row = Omit<PublicProfile, "avatarUrl"> & { avatar_path: string | null; name_key?: string };

const COLS = "id,name,name_key,affiliation,author_pid,linkedin,avatar_path";

export function avatarUrl(path: string | null) {
  const { url } = env();
  return url && path ? `${url}/storage/v1/object/public/avatars/${path.split("/").map(encodeURIComponent).join("/")}` : null;
}

export function toPublic(r: Row): PublicProfile {
  return {
    id: r.id,
    name: r.name,
    affiliation: r.affiliation,
    author_pid: r.author_pid,
    linkedin: r.linkedin,
    avatarUrl: avatarUrl(r.avatar_path),
  };
}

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

const inList = (xs: string[]) => encodeURIComponent(xs.map((x) => `"${x.replace(/"/g, "")}"`).join(","));

export async function getProfile(id: string): Promise<PublicProfile | null> {
  if (!/^[a-z0-9]{8}$/.test(id)) return null;
  const rows = await rest<Row[]>(`profiles?id=eq.${id}&select=${COLS}`);
  return rows?.[0] ? toPublic(rows[0]) : null;
}

/**
 * For a paper's authors: the profile that belongs to each one. A profile that
 * picked this exact author at sign-in wins; otherwise the newest with the same name.
 */
export async function profilesForAuthors(authors: { pid: string; name: string }[]) {
  const out = new Map<string, PublicProfile>();
  if (!authors.length) return out;
  const pids = [...new Set(authors.map((a) => a.pid))];
  const keys = [...new Set(authors.map((a) => nameKeyOf(a.name)).filter(Boolean))];
  const rows =
    (await rest<Row[]>(
      `profiles?select=${COLS}&or=(author_pid.in.(${inList(pids)}),name_key.in.(${inList(keys)}))&order=updated_at.desc`,
    )) ?? [];
  for (const a of authors) {
    const r = rows.find((x) => x.author_pid === a.pid) ?? rows.find((x) => !x.author_pid && x.name_key === nameKeyOf(a.name));
    if (r) out.set(a.pid, toPublic(r));
  }
  return out;
}

export type ProfileList = { id: string; source: Source; papers: PaperSummary[]; updated_at: string };

/** A profile's public Favorite Fours, newest first per collection. */
export async function listsOfProfile(id: string) {
  const rows =
    (await rest<ProfileList[]>(
      `lists?profile_id=eq.${id}&is_public=eq.true&select=id,source,papers,updated_at&order=updated_at.desc`,
    )) ?? [];
  return {
    chi: rows.find((r) => r.source === "chi") ?? null,
    all: rows.find((r) => r.source === "all") ?? null,
  };
}

export type Picker = {
  listId: string;
  name: string;
  affiliation: string | null;
  profile: PublicProfile | null;
};

/** People whose public Favorite Four includes this paper (one entry per person). */
export async function pickersOf(paperId: string, limit = 200): Promise<Picker[]> {
  if (!/^(chi\d{2}-\d+|oa-W\d+)$/.test(paperId)) return [];
  type L = { id: string; name: string; name_key: string; affiliation: string | null; profile_id?: string | null };
  const q = (cols: string) =>
    rest<L[]>(
      `lists?select=${cols}&is_public=eq.true&paper_ids=cs.${encodeURIComponent(`{"${paperId}"}`)}&order=updated_at.desc&limit=${limit}`,
    );
  // Without profile_id too, so the section still works where that column doesn't exist yet.
  const lists = (await q("id,name,name_key,affiliation,profile_id")) ?? (await q("id,name,name_key,affiliation")) ?? [];
  const ids = [...new Set(lists.map((l) => l.profile_id).filter((x): x is string => !!x))];
  const profiles = ids.length ? ((await rest<Row[]>(`profiles?select=${COLS}&id=in.(${inList(ids)})`)) ?? []) : [];
  const byId = new Map(profiles.map((p) => [p.id, toPublic(p)]));
  const seen = new Set<string>();
  const out: Picker[] = [];
  for (const l of lists) {
    const who = l.profile_id ?? `name:${l.name_key}`;
    if (seen.has(who)) continue;
    seen.add(who);
    out.push({ listId: l.id, name: l.name, affiliation: l.affiliation, profile: (l.profile_id && byId.get(l.profile_id)) || null });
  }
  return out;
}

/** The profile a list belongs to (null for lists published before profiles existed). */
export async function profileIdOfList(listId: string) {
  if (!/^[a-z0-9]{8}$/.test(listId)) return null;
  const rows = await rest<{ profile_id: string | null }[]>(`lists?id=eq.${listId}&select=profile_id`);
  return rows?.[0]?.profile_id ?? null;
}

/** The profile that claimed this CHI author at sign-in, if any. */
export async function profileForAuthor(pid: string) {
  if (!/^chi\d{2}-\d+$/.test(pid)) return null;
  const rows = await rest<Row[]>(`profiles?author_pid=eq.${pid}&select=${COLS}&order=updated_at.desc&limit=1`);
  return rows?.[0] ? toPublic(rows[0]) : null;
}

/**
 * Whether signing in as this person opens an existing profile (same rules as
 * the save-profile function): the same CHI author, or the same name unless that
 * profile is a different author. Profiles are public, so this reveals nothing new.
 */
export async function profileExists(nameKey: string, authorPid: string | null) {
  if (authorPid && /^chi\d{2}-\d+$/.test(authorPid)) {
    const byAuthor = await rest<{ id: string }[]>(`profiles?author_pid=eq.${authorPid}&select=id&limit=1`);
    if (byAuthor?.length) return true;
  }
  if (!nameKey) return false;
  const byName = await rest<{ author_pid: string | null }[]>(
    `profiles?name_key=eq.${encodeURIComponent(nameKey)}&select=author_pid&limit=10`,
  );
  return (byName ?? []).some((r) => !authorPid || !r.author_pid || r.author_pid === authorPid);
}
