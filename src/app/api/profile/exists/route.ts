import { getAuthor } from "@/lib/papers";
import { profileExists } from "@/lib/profiles";
import { nameKeyOf } from "@/lib/types";

/** GET /api/profile/exists?name=…&pid=… → { exists } — lets sign-in ask for the right password prompt. */
export async function GET(request: Request) {
  const sp = new URL(request.url).searchParams;
  const name = (sp.get("name") ?? "").trim().slice(0, 60);
  const author = sp.get("pid") ? getAuthor(sp.get("pid")!) : undefined;
  const pid = author && nameKeyOf(author.name) === nameKeyOf(name) ? author.pid : null;
  if (!name) return Response.json({ exists: false });
  return Response.json({ exists: await profileExists(nameKeyOf(name), pid) });
}
