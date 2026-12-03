import { getAuthor } from "@/lib/papers";
import { callProfileFunction, relayProfile } from "@/lib/profile-fn";
import { nameKeyOf, normaliseLinkedIn } from "@/lib/types";

const ID = /^[a-z0-9]{8}$/;


type In = {
  id?: string;
  token?: string;
  name?: string;
  affiliation?: string;
  authorPid?: string | null;
  linkedin?: string;
  /** Sign-in check on app load: the profile id this browser has. */
  resume?: string;
  /** Needed to make a profile, and to sign in to one from a new browser. */
  password?: string;
};


/**
 * POST /api/profile → sign in (no id: re-open or create) or save edits (with id).
 * Body: { id?, token, name, affiliation?, authorPid?, linkedin?, password? }
 */
export async function POST(request: Request) {
  const b = (await request.json().catch(() => null)) as In | null;
  if (!b || typeof b.token !== "string") return Response.json({ error: "Bad request" }, { status: 400 });
  const name = (b.name ?? "").trim().slice(0, 60);
  if (!name) return Response.json({ error: "Name required" }, { status: 400 });
  // Only real programme authors can be claimed; the name must still be that author's.
  const author = b.authorPid ? getAuthor(b.authorPid) : undefined;
  const linkedin = normaliseLinkedIn(b.linkedin);
  if (linkedin === false) return Response.json({ error: "That doesn’t look like a LinkedIn profile link" }, { status: 400 });
  const profile = {
    name,
    name_key: nameKeyOf(name),
    affiliation: (b.affiliation ?? "").trim().slice(0, 120) || null,
    author_pid: author && nameKeyOf(author.name) === nameKeyOf(name) ? author.pid : null,
    linkedin,
  };
  if (b.resume && !ID.test(b.resume)) return Response.json({ error: "Bad id" }, { status: 400 });
  if (b.id) {
    if (!ID.test(b.id)) return Response.json({ error: "Bad id" }, { status: 400 });
    return relayProfile(await callProfileFunction({ action: "update", id: b.id, token: b.token, profile }));
  }
  return relayProfile(
    await callProfileFunction({
      action: "open",
      token: b.token,
      profile,
      ...(typeof b.password === "string" && b.password.length <= 200 ? { password: b.password } : {}),
      // Re-checking a known profile (on app load) must not create one.
      ...(b.resume ? { id: b.resume, create: false } : {}),
    }),
  );
}

/** DELETE /api/profile { id, token } → deletes the profile, its photo and its lists. */
export async function DELETE(request: Request) {
  const b = (await request.json().catch(() => null)) as In | null;
  if (!b?.id || !ID.test(b.id) || typeof b.token !== "string") return Response.json({ error: "Bad request" }, { status: 400 });
  return callProfileFunction({ action: "delete", id: b.id, token: b.token });
}
