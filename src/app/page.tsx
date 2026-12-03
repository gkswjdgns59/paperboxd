import SiteFooter from "@/components/SiteFooter";
import Link from "next/link";
import ListCard from "@/components/ListCard";
import PosterFrame from "@/components/PosterFrame";
import { popularPapers, recentLists } from "@/lib/lists";
import { CHI_PAPERS } from "@/lib/papers";
import { getPaper } from "@/lib/get-paper";
import { readPosters, recentPosterIds } from "@/lib/posters";
import { hash } from "@/lib/seed";
import { toSummary, type PaperSummary } from "@/lib/types";

// Rotating CHI papers, used to top up "Now showing" while few posters exist.
function shelf(n: number) {
  const day = new Date().toISOString().slice(0, 10);
  return [...CHI_PAPERS].sort((a, b) => hash(a.id + day) - hash(b.id + day)).slice(0, n);
}

/** "Now showing": the newest film posters, topped up with CHI papers. */
async function nowShowing(n: number): Promise<PaperSummary[]> {
  const ids = await recentPosterIds(n);
  const made = (await Promise.all(ids.map((id) => getPaper(id).catch(() => null))))
    .filter((p): p is NonNullable<typeof p> => !!p)
    .map(toSummary);
  const seen = new Set(made.map((p) => p.id));
  const extra = shelf(n * 2).filter((p) => !seen.has(p.id)).map(toSummary);
  return [...made, ...extra].slice(0, n);
}

function SectionHead({ id, title, href }: { id: string; title: string; href?: string }) {
  return (
    <div className="flex items-baseline justify-between border-t border-line pt-4">
      <h2 id={id} className="text-sm font-medium">
        {title}
      </h2>
      {href && (
        <Link href={href} className="text-sm text-muted transition-colors hover:text-fg">
          See all
        </Link>
      )}
    </div>
  );
}

export default async function Home() {
  const [papers, popular, lists] = await Promise.all([nowShowing(10), popularPapers(5), recentLists(3)]);
  const posters = await readPosters([
    ...papers.map((p) => p.id),
    ...popular.map((r) => r.paper.id),
    ...lists.flatMap((l) => l.papers.map((p) => p.id)),
  ]);
  return (
    <>
    <div className="mx-auto w-full max-w-5xl px-5">
      <section className="mx-auto flex flex-col items-center pb-16 pt-16 text-center sm:pb-24 sm:pt-28">
        <h1 className="whitespace-nowrap font-serif text-[clamp(26px,7.4vw,60px)] leading-[1.05] tracking-[-0.02em]">
          Your four favorite papers
        </h1>
        <p className="mt-4 whitespace-nowrap text-[clamp(13px,3.7vw,17px)] text-muted">
          Pick four papers. Share them as film posters.
        </p>
        <Link
          href="/build"
          className="mt-8 rounded-full bg-btn px-5 py-2.5 text-sm font-medium text-btn-fg transition-[opacity,transform] hover:opacity-85 active:scale-[0.97]"
        >
          Make your Favorite Four
        </Link>
      </section>

      <section id="now-showing" aria-labelledby="shelf-h" className="mb-14">
        <div className="flex items-baseline justify-between border-t border-line pt-4">
          <h2 id="shelf-h" className="text-sm font-medium">
            Now showing
          </h2>
        </div>
        <ul className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4">
          {papers.map((p) => (
            <li key={p.id}>
              <Link href={`/paper/${p.id}`} className="group block">
                <div className="transition-transform duration-300 group-hover:-translate-y-1">
                  <PosterFrame paper={p} poster={posters[p.id] ?? { status: "none" }} />
                </div>
                <p className="mt-2 line-clamp-2 text-[13px] leading-snug text-muted group-hover:text-fg">{p.title}</p>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {popular.length > 0 && (
        <section aria-labelledby="popular-h" className="mb-14">
          <SectionHead id="popular-h" title="Popular" href="/popular" />
          <ol className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4">
            {popular.map((r, i) => (
              <li key={r.paper.id} className={i > 2 ? "max-sm:hidden" : ""}>
                <Link href={`/paper/${r.paper.id}`} className="group block">
                  <div className="transition-transform duration-300 group-hover:-translate-y-1">
                    <PosterFrame paper={r.paper} poster={posters[r.paper.id] ?? { status: "none" }} />
                  </div>
                  <p className="mt-2 line-clamp-2 text-[13px] leading-snug text-muted group-hover:text-fg">
                    <span className="tabular-nums text-fg">{i + 1}</span> {r.paper.title}
                  </p>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {lists.length > 0 && (
        <section aria-labelledby="lists-h" className="mb-14">
          <SectionHead id="lists-h" title="Recent lists" href="/explore" />
          <ul className="mt-5 grid grid-cols-1 gap-x-6 gap-y-8 min-[480px]:grid-cols-2 lg:grid-cols-3">
            {lists.map((l) => (
              <li key={l.id}>
                <ListCard list={l} posters={posters} />
              </li>
            ))}
          </ul>
        </section>
      )}


    </div>
    <SiteFooter />
    </>
  );
}
