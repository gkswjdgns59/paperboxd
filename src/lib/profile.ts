"use client";

import { useSyncExternalStore } from "react";
import { browserToken, resetBrowserToken, setMyList } from "./mylist";
import { importServerLists } from "./store";
import type { PaperSummary, Source } from "./types";
import { nameKeyOf } from "./types";

// The profile lives on the server. A password is set when it is made and is
// needed to sign in from another browser; a browser that signed in holds a
// secret token that may edit the profile. The copy kept here makes the header
// and the builder work instantly.

export type Profile = {
  /** Server id; missing until the first successful sync. */
  id?: string;
  name: string;
  affiliation: string;
  /** The CHI programme author this person picked at sign-in. */
  authorPid?: string | null;
  linkedin?: string | null;
  avatarUrl?: string | null;
};

type ServerProfile = {
  id: string;
  name: string;
  affiliation: string | null;
  author_pid: string | null;
  linkedin: string | null;
  avatarUrl: string | null;
};

const KEY = "paperboxd:profile:v1";
const listeners = new Set<() => void>();
let cache: Profile | null | undefined;

function load(): Profile | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<Profile>;
    return p.name ? { ...p, name: p.name, affiliation: p.affiliation ?? "" } : null;
  } catch {
    return null;
  }
}

function snapshot() {
  if (cache === undefined) cache = load();
  return cache;
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setProfile(p: Profile | null) {
  cache = p;
  try {
    if (p) localStorage.setItem(KEY, JSON.stringify(p));
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

export function getProfile() {
  return snapshot();
}

/** Ask the header's account button to open the sign-in panel. */
export function requestSignIn() {
  window.dispatchEvent(new Event("paperboxd:signin"));
}

export function useProfile() {
  return useSyncExternalStore(subscribe, snapshot, () => null);
}

const fromServer = (s: ServerProfile): Profile => ({
  id: s.id,
  name: s.name,
  affiliation: s.affiliation ?? "",
  authorPid: s.author_pid,
  linkedin: s.linkedin,
  avatarUrl: s.avatarUrl,
});

type Result = { ok: true; profile: Profile } | { ok: false; error: string; status?: number; code?: string };
type ServerList = { id: string; source: Source; papers: PaperSummary[]; is_public: boolean };

async function send(url: string, init: RequestInit): Promise<Result> {
  try {
    const res = await fetch(url, init);
    const data = (await res.json().catch(() => ({}))) as {
      profile?: ServerProfile;
      lists?: ServerList[];
      error?: string;
      code?: string;
    };
    if (!res.ok) {
      return { ok: false, error: data.error ?? "Something went wrong. Please try again.", status: res.status, code: data.code };
    }
    if (!data.profile) return { ok: false, error: "Something went wrong. Please try again." };
    const p = fromServer(data.profile);
    // Sign-in answers carry the profile's lists: this device shows the same Favorite Four.
    if (data.lists) {
      const who = nameKeyOf(p.name);
      importServerLists(who, data.lists);
      for (const l of data.lists) setMyList(who, l.source, { id: l.id, isPublic: l.is_public });
    }
    setProfile(p);
    return { ok: true, profile: p };
  } catch {
    return { ok: false, error: "Couldn’t reach the server. Check your connection and try again." };
  }
}

const post = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

/**
 * Sign in. The same CHI author (or the same name) always gets the same
 * profile, on any device, with its Favorite Four. A new profile is made with
 * the password given; an existing one needs its password.
 */
export async function signIn(input: { name: string; affiliation: string; authorPid: string | null; password: string }) {
  const prev = snapshot();
  const r = await send("/api/profile", post({ token: browserToken(), ...input }));
  if (r.ok && prev && nameKeyOf(prev.name) !== nameKeyOf(r.profile.name)) renameLocal(prev.name, r.profile.name);
  return r;
}

/** Does signing in as this person open an existing profile? (null when unknown) */
export async function profileExists(name: string, authorPid: string | null, signal?: AbortSignal): Promise<boolean | null> {
  try {
    const q = new URLSearchParams({ name, ...(authorPid ? { pid: authorPid } : {}) });
    const res = await fetch(`/api/profile/exists?${q}`, { signal });
    return res.ok ? ((await res.json()) as { exists: boolean }).exists : null;
  } catch {
    return null;
  }
}

/** Signs out here, and makes this browser's old token useless on the server. */
export async function signOut() {
  const token = browserToken();
  await fetch("/api/profile/signout", post({ token })).catch(() => null);
  resetBrowserToken();
  setProfile(null);
}

const SYNCED = "paperboxd:profile-synced";

/** Once per visit: re-check the profile with the server, picking up edits made on other devices. */
export async function syncProfile() {
  const p = snapshot();
  if (!p) return null;
  // A name kept only on this device (from before passwords): sign in properly.
  if (!p.id) {
    setProfile(null);
    return null;
  }
  try {
    if (p.id && sessionStorage.getItem(SYNCED) === p.id) return { ok: true, profile: p } as Result;
  } catch {
    /* ignore */
  }
  const r = await send(
    "/api/profile",
    post({ token: browserToken(), name: p.name, affiliation: p.affiliation, authorPid: p.authorPid ?? null, resume: p.id }),
  );
  // The profile was deleted, or this browser was signed out: sign out here too.
  if (!r.ok && (r.status === 404 || r.status === 401)) setProfile(null);
  if (r.ok) {
    try {
      sessionStorage.setItem(SYNCED, r.profile.id!);
    } catch {
      /* ignore */
    }
  }
  return r;
}

export async function saveProfile(patch: { name: string; affiliation: string; authorPid: string | null; linkedin: string }) {
  const p = snapshot();
  if (!p?.id) return { ok: false, error: "Not signed in" } as Result;
  if (nameKeyOf(p.name) !== nameKeyOf(patch.name)) renameLocal(p.name, patch.name);
  return send("/api/profile", post({ id: p.id, token: browserToken(), ...patch }));
}

export async function uploadAvatar(file: Blob) {
  const p = snapshot();
  if (!p?.id) return { ok: false, error: "Not signed in" } as Result;
  const form = new FormData();
  form.set("id", p.id);
  form.set("token", browserToken());
  form.set("file", file, "avatar.jpg");
  return send("/api/profile/avatar", { method: "POST", body: form });
}

export async function removeAvatar() {
  const p = snapshot();
  if (!p?.id) return { ok: false, error: "Not signed in" } as Result;
  return send("/api/profile/avatar", { ...post({ id: p.id, token: browserToken() }), method: "DELETE" });
}

/** Deletes the profile, its photo and its public lists on the server, then signs out. */
export async function deleteProfile(): Promise<{ ok: boolean; error?: string }> {
  const p = snapshot();
  if (!p?.id) {
    setProfile(null);
    return { ok: true };
  }
  try {
    const res = await fetch("/api/profile", { ...post({ id: p.id, token: browserToken() }), method: "DELETE" });
    if (!res.ok) return { ok: false, error: "Couldn’t delete your profile. Please try again." };
  } catch {
    return { ok: false, error: "Couldn’t reach the server. Check your connection and try again." };
  }
  setProfile(null);
  return { ok: true };
}

/** Carry this browser's lists over when someone changes their sign-in name. */
function renameLocal(fromName: string, toName: string) {
  const from = nameKeyOf(fromName);
  const to = nameKeyOf(toName);
  try {
    for (const prefix of ["paperboxd:draft:v2:", "paperboxd:list:v2:"]) {
      const v = localStorage.getItem(prefix + (from || "guest"));
      if (v && !localStorage.getItem(prefix + (to || "guest"))) localStorage.setItem(prefix + to, v);
    }
  } catch {
    /* ignore */
  }
}

export { firstName } from "./types";
