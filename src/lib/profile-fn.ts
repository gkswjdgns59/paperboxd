import "server-only";
import { env } from "./posters";
import { avatarUrl } from "./profiles";

/** Forwards a request to the `save-profile` Edge Function with the shared secret. */
export async function callProfileFunction(body: unknown) {
  const { url } = env();
  const secret = process.env.POSTER_SECRET?.trim();
  if (!url || !secret) return Response.json({ error: "Not configured" }, { status: 503 });
  const res = await fetch(`${url}/functions/v1/save-profile`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-poster-secret": secret },
    body: JSON.stringify(body),
  }).catch(() => null);
  if (!res) return Response.json({ error: "Unavailable" }, { status: 502 });
  const data = await res.json().catch(() => ({}));
  return Response.json(data, { status: res.status });
}

/** Passes the function's answer on, turning the stored photo path into a public URL. */
export async function relayProfile(res: Response) {
  const data = (await res.json().catch(() => ({}))) as { profile?: { avatar_path: string | null } & Record<string, unknown> };
  if (!res.ok || !data.profile) return Response.json(data, { status: res.status });
  const { avatar_path, ...rest } = data.profile;
  return Response.json({ ...data, profile: { ...rest, avatarUrl: avatarUrl(avatar_path) } });
}
