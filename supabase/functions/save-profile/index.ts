// Saves, re-opens and deletes public profiles, and stores their photos.
// Called only by the Next.js server, guarded by the POSTER_SECRET header.
// The browser keeps a random edit token; we store only its SHA-256 hash.
//
// Passwords are stored only as salted PBKDF2-SHA-256 hashes (profile_passwords).
//
// Secrets: POSTER_SECRET (required), PROFILE_DAILY_LIMIT (optional, default 1000 new profiles / 24h)

import { createClient } from "jsr:@supabase/supabase-js@2.119.2";

type Fields = {
  name: string;
  name_key: string;
  affiliation: string | null;
  author_pid: string | null;
  linkedin: string | null;
};

type Body =
  | { action: "open"; id?: string; token: string; profile: Fields; password?: string; create?: boolean }
  | { action: "signout"; token: string }
  | { action: "update"; id: string; token: string; profile: Fields }
  | { action: "avatar"; id: string; token: string; image: string; type: string }
  | { action: "remove-avatar"; id: string; token: string }
  | { action: "delete"; id: string; token: string };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomId(n = 8) {
  const abc = "abcdefghijkmnpqrstuvwxyz23456789";
  return [...crypto.getRandomValues(new Uint8Array(n))].map((b) => abc[b % abc.length]).join("");
}

// ── Passwords ──
const ITERATIONS = 210_000;
const MAX_FAILS = 10; // wrong passwords per profile …
const FAIL_WINDOW_MS = 15 * 60_000; // … per 15 minutes

const b64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

function validPassword(pw: unknown): pw is string {
  return typeof pw === "string" && pw.length >= 4 && pw.length <= 200;
}

async function hashPassword(pw: string, salt?: string, iterations = ITERATIONS) {
  const saltBytes = salt ? unb64(salt) : crypto.getRandomValues(new Uint8Array(16));
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(pw), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: saltBytes, iterations }, material, 256);
  return { hash: b64(new Uint8Array(bits)), salt: b64(saltBytes), iterations };
}

/** Constant-time string comparison. */
function sameText(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const COLS = "id,name,affiliation,author_pid,linkedin,avatar_path";
const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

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

  // Point this browser's lists under the same name at the profile, and keep their labels in step.
  async function linkLists(id: string, p: Fields) {
    await sb.from("lists").update({ profile_id: id }).eq("token_hash", hash).eq("name_key", p.name_key);
    await sb.from("lists").update({ name: p.name, name_key: p.name_key, affiliation: p.affiliation }).eq("profile_id", id);
  }

  /** True when this browser's token may edit the profile (made it, or signed in to it). */
  async function owns(profile: { id: string; token_hash: string }) {
    if (profile.token_hash === hash) return true;
    const { data } = await sb
      .from("profile_tokens")
      .select("profile_id")
      .eq("token_hash", hash)
      .eq("profile_id", profile.id)
      .maybeSingle();
    return !!data;
  }

  async function listsOf(id: string) {
    const { data } = await sb
      .from("lists")
      .select("id,source,papers,is_public")
      .eq("profile_id", id)
      .order("updated_at", { ascending: false });
    return data ?? [];
  }

  // ── Sign in. Each person (the same CHI author, or the same name) has one
  // profile. A new profile is made with a password; signing in to an existing
  // one from another browser needs that password. Browsers already signed in
  // (registered in profile_tokens) are let through without it.
  if (body.action === "open") {
    const p = body.profile;
    const SEL = COLS + ",token_hash,created_at";
    let canon: (Record<string, unknown> & { id: string; token_hash: string; author_pid: string | null; affiliation: string | null }) | null = null;
    if (p.author_pid) {
      const { data } = await sb.from("profiles").select(SEL).eq("author_pid", p.author_pid).order("created_at").limit(1).maybeSingle();
      canon = data;
    }
    if (!canon) {
      // Same name — unless that profile belongs to a different CHI author.
      const { data } = await sb.from("profiles").select(SEL).eq("name_key", p.name_key).order("created_at").limit(10);
      canon = (data ?? []).find((r) => !p.author_pid || !r.author_pid || r.author_pid === p.author_pid) ?? null;
    }
    // Not found by name: the profile this browser uses may have been renamed on another device.
    if (!canon && body.id && /^[a-z0-9]{8}$/.test(body.id)) {
      const { data } = await sb.from("profiles").select(SEL).eq("id", body.id).maybeSingle();
      if (data && (await owns(data))) canon = data;
    }

    if (canon) {
      const id = canon.id;
      if (!(await owns(canon))) {
        // A re-check from a browser that was signed out elsewhere: sign in again.
        if (body.create === false) return json({ error: "Please sign in again.", code: "signed_out" }, 401);
        if (!validPassword(body.password)) {
          return json({ error: "Enter the password for this profile.", code: "password_needed" }, 401);
        }
        const since = new Date(Date.now() - FAIL_WINDOW_MS).toISOString();
        const { count } = await sb
          .from("sign_in_failures")
          .select("id", { count: "exact", head: true })
          .eq("profile_id", id)
          .gte("at", since);
        if ((count ?? 0) >= MAX_FAILS) {
          return json({ error: "Too many wrong passwords. Please try again in 15 minutes.", code: "locked" }, 429);
        }
        const { data: stored } = await sb.from("profile_passwords").select("hash,salt,iterations").eq("profile_id", id).maybeSingle();
        const ok = !!stored && sameText((await hashPassword(body.password, stored.salt, stored.iterations)).hash, stored.hash);
        if (!ok) {
          await sb.from("sign_in_failures").insert({ profile_id: id });
          return json({ error: "Wrong password for this profile.", code: "wrong_password" }, 401);
        }
        await sb.from("sign_in_failures").delete().eq("profile_id", id);
        await sb.from("profile_tokens").upsert({ token_hash: hash, profile_id: id }, { ignoreDuplicates: true });
      }
      // Fill in what the profile lacks; never overwrite what was set elsewhere.
      const fill: Record<string, unknown> = {};
      if (!canon.author_pid && p.author_pid) fill.author_pid = p.author_pid;
      if (!canon.affiliation && p.affiliation) fill.affiliation = p.affiliation;
      if (Object.keys(fill).length) await sb.from("profiles").update(fill).eq("id", id);

      const { data: profile } = await sb.from("profiles").select(COLS).eq("id", id).single();
      return json({ profile, lists: await listsOf(id) });
    }

    if (body.create === false) return json({ error: "Not found" }, 404);
    if (!validPassword(body.password)) {
      return json({ error: "Choose a password of at least 4 characters.", code: "password_needed" }, 400);
    }

    const limit = Number(Deno.env.get("PROFILE_DAILY_LIMIT") ?? 1000);
    const { count } = await sb
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
    if ((count ?? 0) >= limit) return json({ error: "Too many new profiles today" }, 429);

    const pw = await hashPassword(body.password);
    for (let attempt = 0; attempt < 3; attempt++) {
      const { data, error } = await sb
        .from("profiles")
        .insert({ id: randomId(), token_hash: hash, ...p, linkedin: null })
        .select(COLS)
        .single();
      if (!error) {
        const saved = await sb.from("profile_passwords").insert({ profile_id: data.id, ...pw });
        if (saved.error) {
          await sb.from("profiles").delete().eq("id", data.id);
          return json({ error: saved.error.message }, 500);
        }
        await linkLists(data.id, p);
        return json({ profile: data, lists: await listsOf(data.id) });
      }
      if (!/duplicate/i.test(error.message)) return json({ error: error.message }, 500);
    }
    return json({ error: "Could not allocate id" }, 500);
  }

  // ── Sign out: this browser's token stops working for every profile and list.
  if (body.action === "signout") {
    const dead = await sha256(crypto.randomUUID());
    await sb.from("profile_tokens").delete().eq("token_hash", hash);
    await sb.from("profiles").update({ token_hash: dead }).eq("token_hash", hash);
    await sb.from("lists").update({ token_hash: dead }).eq("token_hash", hash).not("profile_id", "is", null);
    return json({ ok: true });
  }

  // ── Everything else needs an existing profile owned by this token.
  const id = /^[a-z0-9]{8}$/.test(body.id) ? body.id : "";
  const { data: row } = id
    ? await sb.from("profiles").select("id,token_hash,avatar_path").eq("id", id).maybeSingle()
    : { data: null };
  if (!row) return json({ error: "Not found" }, 404);
  if (!(await owns(row))) return json({ error: "Forbidden" }, 403);

  // Removes every stored photo of this profile (also catches leftovers from failed uploads).
  async function clearPhotos() {
    const { data: files } = await sb.storage.from("avatars").list(id, { limit: 100 });
    if (files?.length) await sb.storage.from("avatars").remove(files.map((f) => `${id}/${f.name}`));
  }

  if (body.action === "update") {
    const p = body.profile;
    // A name or CHI author already used by someone else's profile can't be taken over.
    const others = async (col: "author_pid" | "name_key", v: string) =>
      (await sb.from("profiles").select("author_pid").neq("id", id).eq(col, v).limit(10)).data ?? [];
    const clash =
      (p.author_pid && (await others("author_pid", p.author_pid)).length > 0) ||
      (await others("name_key", p.name_key)).some((r) => !p.author_pid || !r.author_pid || r.author_pid === p.author_pid);
    if (clash) return json({ error: "Another profile already uses this name.", code: "name_taken" }, 409);
    const { data, error } = await sb
      .from("profiles")
      .update({ ...p, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select(COLS)
      .single();
    if (error) return json({ error: error.message }, 500);
    await linkLists(id, p);
    return json({ profile: data });
  }

  if (body.action === "avatar") {
    const ext = EXT[body.type];
    if (!ext || typeof body.image !== "string") return json({ error: "Bad image" }, 400);
    const bytes = Uint8Array.from(atob(body.image), (c) => c.charCodeAt(0));
    if (bytes.length > 1_048_576) return json({ error: "Image too large" }, 413);
    const path = `${id}/${randomId(12)}.${ext}`;
    const up = await sb.storage.from("avatars").upload(path, bytes, {
      contentType: body.type,
      // Short CDN cache: a replaced or deleted photo must stop being served soon.
      // Each upload gets a new random path, so this costs little.
      cacheControl: "60",
    });
    if (up.error) return json({ error: up.error.message }, 500);
    const { data, error } = await sb
      .from("profiles")
      .update({ avatar_path: path, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select(COLS)
      .single();
    if (error) {
      await sb.storage.from("avatars").remove([path]);
      return json({ error: error.message }, 500);
    }
    // The old photo is deleted from storage, not just unlinked.
    const { data: files } = await sb.storage.from("avatars").list(id, { limit: 100 });
    const stale = (files ?? []).map((f) => `${id}/${f.name}`).filter((f) => f !== path);
    if (stale.length) await sb.storage.from("avatars").remove(stale);
    return json({ profile: data });
  }

  if (body.action === "remove-avatar") {
    await clearPhotos();
    const { data, error } = await sb
      .from("profiles")
      .update({ avatar_path: null, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select(COLS)
      .single();
    if (error) return json({ error: error.message }, 500);
    return json({ profile: data });
  }

  if (body.action === "delete") {
    // Deleting a profile removes its photo and the lists it published.
    await clearPhotos();
    await sb.from("lists").delete().eq("profile_id", id);
    const { error } = await sb.from("profiles").delete().eq("id", id);
    if (error) return json({ error: error.message }, 500);
    return json({ ok: true });
  }

  return json({ error: "Unknown action" }, 400);
});
