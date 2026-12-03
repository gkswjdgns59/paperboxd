// Saves a Favorite Four list. Called only by the Next.js server (which looks
// the papers up itself), guarded by the same POSTER_SECRET header.
// The browser keeps a random edit token; we store only its SHA-256 hash.
//
// Secrets: POSTER_SECRET (required), LIST_DAILY_LIMIT (optional, default 1000 new lists / 24h)

import { createClient } from "jsr:@supabase/supabase-js@2.119.2";

type Body = {
  action: "save" | "delete";
  id?: string;
  token: string;
  list?: {
    name: string;
    name_key: string;
    affiliation: string | null;
    source: "chi" | "all";
    paper_ids: string[];
    papers: unknown[];
    is_public: boolean;
  };
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function newId() {
  const abc = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return [...bytes].map((b) => abc[b % abc.length]).join("");
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const secret = Deno.env.get("POSTER_SECRET");
  if (!secret || req.headers.get("x-poster-secret") !== secret) return json({ error: "Unauthorized" }, 401);

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return json({ error: "Bad JSON" }, 400);
  }
  if (typeof body.token !== "string" || body.token.length < 32 || body.token.length > 128) {
    return json({ error: "Bad token" }, 400);
  }

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const hash = await sha256(body.token);

  // Profiles this browser may act for: ones it created, and ones it signed in to.
  const { data: signedIn } = await sb.from("profile_tokens").select("profile_id").eq("token_hash", hash);
  const tokenProfiles = new Set((signedIn ?? []).map((r) => r.profile_id as string));
  const { data: made } = await sb.from("profiles").select("id").eq("token_hash", hash);
  for (const r of made ?? []) tokenProfiles.add(r.id);

  // Existing list: it belongs to a profile this browser is signed in to (or, with no profile, this browser made it).
  let id = body.id && /^[a-z0-9]{8}$/.test(body.id) ? body.id : undefined;
  if (id) {
    const { data } = await sb.from("lists").select("token_hash,profile_id").eq("id", id).maybeSingle();
    if (!data) id = undefined; // gone: create a fresh one below
    else if (data.profile_id ? !tokenProfiles.has(data.profile_id) : data.token_hash !== hash) {
      return json({ error: "Forbidden" }, 403);
    }
  }

  if (body.action === "delete") {
    if (id) await sb.from("lists").delete().eq("id", id);
    return json({ ok: true });
  }

  const l = body.list;
  if (!l) return json({ error: "Missing list" }, 400);
  // Lists belong to a profile this browser is signed in to; the name shown on
  // the list is always that profile's, never one sent by the browser.
  const { data: owners } = tokenProfiles.size
    ? await sb.from("profiles").select("id,name,name_key,affiliation").in("id", [...tokenProfiles]).order("created_at")
    : { data: [] };
  const owner = (owners ?? []).find((o) => o.name_key === l.name_key) ?? (owners?.length === 1 ? owners[0] : null);
  if (!owner) return json({ error: "Sign in to publish your Favorite Four." }, 403);
  const row = {
    ...l,
    name: owner.name,
    name_key: owner.name_key,
    affiliation: owner.affiliation,
    profile_id: owner.id,
    updated_at: new Date().toISOString(),
  };

  // One list per profile and collection, whichever device saves it.
  if (!id) {
    const { data: existing } = await sb
      .from("lists")
      .select("id")
      .eq("profile_id", owner.id)
      .eq("source", l.source)
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (existing) id = existing.id;
  }

  if (id) {
    const { error } = await sb.from("lists").update(row).eq("id", id);
    if (error) return json({ error: error.message }, 500);
    return json({ id });
  }

  const limit = Number(Deno.env.get("LIST_DAILY_LIMIT") ?? 1000);
  const { count } = await sb
    .from("lists")
    .select("id", { count: "exact", head: true })
    .gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
  if ((count ?? 0) >= limit) return json({ error: "Too many new lists today" }, 429);

  for (let attempt = 0; attempt < 3; attempt++) {
    const fresh = newId();
    const { error } = await sb.from("lists").insert({ id: fresh, token_hash: hash, ...row });
    if (!error) return json({ id: fresh });
    if (!/duplicate/i.test(error.message)) return json({ error: error.message }, 500);
  }
  return json({ error: "Could not allocate id" }, 500);
});
