import { callProfileFunction } from "@/lib/profile-fn";

/** POST /api/profile/signout { token } → this browser's token stops working on the server. */
export async function POST(request: Request) {
  const b = (await request.json().catch(() => null)) as { token?: unknown } | null;
  if (typeof b?.token !== "string") return Response.json({ error: "Bad request" }, { status: 400 });
  return callProfileFunction({ action: "signout", token: b.token });
}
