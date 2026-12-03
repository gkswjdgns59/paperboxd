import { getPaper } from "@/lib/get-paper";
import { readPoster, requestPoster } from "@/lib/posters";
import { isChiId } from "@/lib/types";

const VALID = /^(chi\d{2}-\d+|oa-W\d+)$/;

/** GET /api/poster?id=… → current poster state. */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!VALID.test(id)) return Response.json({ status: "none" }, { status: 400 });
  return Response.json(await readPoster(id), { headers: { "Cache-Control": "no-store" } });
}

/** POST /api/poster {id} → start generating if there is no poster yet. */
export async function POST(request: Request) {
  const { id } = (await request.json().catch(() => ({}))) as { id?: string };
  if (!id || !VALID.test(id)) return Response.json({ status: "none" }, { status: 400 });

  const current = await readPoster(id);
  if (current.status === "ready" || current.status === "generating") return Response.json(current);

  const paper = await getPaper(id);
  if (!paper) return Response.json({ status: "none" }, { status: 404 });

  const result = await requestPoster({
    id: paper.id,
    title: paper.title,
    abstract: paper.abstract,
    authors: paper.authors.map((a) => a.name),
    // The poster credit reads "CHI 2027", not the session name.
    venue: isChiId(paper.id) ? "CHI" : paper.session,
    year: paper.year,
  });
  return Response.json(result, { status: result.status === "limited" ? 429 : 200 });
}
