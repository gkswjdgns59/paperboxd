import { searchChi } from "@/lib/papers";
import { searchOpenAlex } from "@/lib/openalex";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").slice(0, 200).trim();
  const source = searchParams.get("source") === "all" ? "all" : "chi";
  if (q.length < 2) return Response.json({ results: [] });

  try {
    const results = source === "all" ? await searchOpenAlex(q) : searchChi(q);
    return Response.json({ results });
  } catch (err) {
    console.error("search failed", source, err);
    return Response.json(
      { results: [], error: "Search is temporarily unavailable. Please try again." },
      { status: 502 },
    );
  }
}
