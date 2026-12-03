import { searchAuthors } from "@/lib/papers";

/** GET /api/authors?q=… → CHI authors whose name matches (for the sign-in picker). */
export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").slice(0, 60).trim();
  if (q.length < 2) return Response.json({ results: [] });
  return Response.json({ results: searchAuthors(q) }, { headers: { "Cache-Control": "public, max-age=3600" } });
}
