import { getPaper } from "@/lib/get-paper";
import { env } from "@/lib/posters";
import { nameKey } from "@/lib/lists";
import { toSummary } from "@/lib/types";

const VALID = /^(chi\d{2}-\d+|oa-W\d+)$/;

async function callFunction(body: unknown) {
  const { url } = env();
  const secret = process.env.POSTER_SECRET?.trim();
  if (!url || !secret) return Response.json({ error: "Not configured" }, { status: 503 });
  const res = await fetch(`${url}/functions/v1/save-list`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-poster-secret": secret },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return Response.json(data, { status: res.status });
}

/**
 * POST /api/list → create or update this browser's list.
 * Body: { id?, token, name, affiliation?, source, paperIds[4], isPublic }
 * Paper details are looked up here, never taken from the client.
 */
export async function POST(request: Request) {
  const b = (await request.json().catch(() => null)) as {
    id?: string;
    token?: string;
    name?: string;
    affiliation?: string;
    source?: string;
    paperIds?: string[];
    isPublic?: boolean;
  } | null;
  if (!b || typeof b.token !== "string") return Response.json({ error: "Bad request" }, { status: 400 });

  const name = (b.name ?? "").trim().slice(0, 60);
  const ids = Array.isArray(b.paperIds) ? b.paperIds : [];
  if (!name || ids.length !== 4 || new Set(ids).size !== 4 || !ids.every((i) => VALID.test(i))) {
    return Response.json({ error: "Bad list" }, { status: 400 });
  }
  const papers = await Promise.all(ids.map((i) => getPaper(i)));
  if (papers.some((p) => !p)) return Response.json({ error: "Unknown paper" }, { status: 400 });

  return callFunction({
    action: "save",
    id: b.id,
    token: b.token,
    list: {
      name,
      name_key: nameKey(name),
      affiliation: (b.affiliation ?? "").trim().slice(0, 120) || null,
      // A CHI '27 list may only hold CHI '27 papers.
      source: b.source === "all" || !ids.every((i) => i.startsWith("chi")) ? "all" : "chi",
      paper_ids: ids,
      papers: papers.map((p) => toSummary(p!)),
      is_public: b.isPublic !== false,
    },
  });
}

/** DELETE /api/list { id, token } */
export async function DELETE(request: Request) {
  const b = (await request.json().catch(() => null)) as { id?: string; token?: string } | null;
  if (!b?.id || typeof b.token !== "string") return Response.json({ error: "Bad request" }, { status: 400 });
  return callFunction({ action: "delete", id: b.id, token: b.token });
}
