import type { Metadata } from "next";
import Link from "next/link";
import PosterFrame from "@/components/PosterFrame";
import SiteFooter from "@/components/SiteFooter";
import { popularPapers } from "@/lib/lists";
import { readPosters } from "@/lib/posters";

export const metadata: Metadata = { title: "Popular papers · Paperboxd" };

function byline(authors: string[]) {
  return authors.length > 2 ? `${authors[0]} et al.` : authors.join(" & ");
}

export default async function Popular() {
  const rows = await popularPapers(50);
  const posters = await readPosters(rows.map((r) => r.paper.id));

  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-5 pt-10 sm:pt-14">
        <h1 className="font-serif text-[36px] leading-none tracking-[-0.015em] sm:text-[44px]">Popular</h1>
        {rows.length ? (
          <ol className="mt-8 divide-y divide-line border-y border-line">
            {rows.map((r, i) => (
              <li key={r.paper.id}>
                <Link href={`/paper/${r.paper.id}`} className="group flex items-center gap-4 py-3.5 sm:gap-5">
                  <span className="w-6 shrink-0 text-right font-serif text-lg tabular-nums text-muted">{i + 1}</span>
                  <div className="w-12 shrink-0 sm:w-14">
                    <PosterFrame paper={r.paper} poster={posters[r.paper.id] ?? { status: "none" }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-serif text-[17px] leading-snug group-hover:underline group-hover:decoration-line group-hover:underline-offset-4">
                      {r.paper.title}
                    </p>
                    <p className="mt-1 truncate text-[13px] text-muted">{byline(r.paper.authors)}</p>
                  </div>
                  <span className="shrink-0 text-[13px] tabular-nums text-muted">
                    {r.picks} {r.picks === 1 ? "list" : "lists"}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-10 text-[15px] text-muted">
            Rankings appear once people publish their lists.{" "}
            <Link href="/build" className="text-fg underline decoration-line underline-offset-4 hover:decoration-fg">
              Make yours
            </Link>
          </p>
        )}
      </div>
      <SiteFooter />
    </>
  );
}
