import SiteFooter from "@/components/SiteFooter";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import BackLink from "@/components/BackLink";
import InfoTip from "@/components/InfoTip";
import { PickerChip } from "@/components/Pickers";
import PosterViewer from "@/components/PosterViewer";
import SessionMeta from "@/components/SessionMeta";
import { IconArrowUpRight, IconChevronDown } from "@/components/icons";
import { getPaper } from "@/lib/get-paper";
import { getSession, papersInSession } from "@/lib/papers";
import { readPoster } from "@/lib/posters";
import { pickersOf, profilesForAuthors } from "@/lib/profiles";
import { toSummary } from "@/lib/types";

export async function generateMetadata(props: PageProps<"/paper/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const paper = await getPaper(decodeURIComponent(id));
  return { title: paper ? `${paper.title} · Paperboxd` : "Paper not found · Paperboxd" };
}

const SHOWN_PICKERS = 6;

export default async function PaperPage(props: PageProps<"/paper/[id]">) {
  const { id } = await props.params;
  const paper = await getPaper(decodeURIComponent(id));
  if (!paper) notFound();
  const summary = toSummary(paper);
  const [poster, profiles, pickers] = await Promise.all([
    readPoster(paper.id).catch(() => null),
    profilesForAuthors(paper.authors),
    pickersOf(paper.id),
  ]);
  const film = poster?.status === "ready" && poster.synopsis ? poster : null;
  const isChi = paper.id.startsWith("chi");
  const session = isChi ? getSession(paper.sessionId) : undefined;
  const siblings = session ? papersInSession(session.id).filter((p) => p.id !== paper.id) : [];
  const venue = isChi ? `CHI ${paper.year ?? ""}`.trim() : paper.year;

  return (
    <>
      <article className="mx-auto w-full max-w-4xl px-5 pt-5 sm:pt-8">
        <BackLink href="/" label="Home" />
        <div className="mt-5 grid grid-cols-[1fr_30%] gap-5 sm:mt-8 sm:grid-cols-[1fr_220px] sm:gap-12">
          <header className="min-w-0">
            <p className="flex items-center gap-2 text-[13px] text-muted">
              {venue}
              {paper.type !== "Paper" && (
                <span className="rounded-full border border-line px-2 py-px text-[11px]">{paper.type}</span>
              )}
            </p>
            <h1 className="mt-2 font-serif text-[28px] leading-[1.08] tracking-[-0.015em] sm:text-[44px]">{paper.title}</h1>
            {paper.doi && (
              <a
                href={paper.doi}
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex items-center gap-1 text-sm underline decoration-line underline-offset-4 transition-colors hover:decoration-fg"
              >
                Read the paper
                <IconArrowUpRight width={15} height={15} aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            )}

            {session && (
              <div className="mt-6 max-w-md max-sm:hidden">
                <SessionInfo session={session} siblings={siblings} />
              </div>
            )}
          </header>
          <div>
            <PosterViewer paper={summary} />
          </div>
        </div>

        {/* Phones: the session sits under the title row, full width. */}
        {session && (
          <div className="mt-5 sm:hidden">
            <SessionInfo session={session} siblings={siblings} />
          </div>
        )}

        {film && (
          <section aria-labelledby="synopsis-h" className="mt-14">
            <div className="flex items-center gap-1 border-b border-line pb-2">
              <h2 id="synopsis-h" className="text-sm font-medium">
                Synopsis
              </h2>
              <InfoTip
                label="What is the synopsis?"
                text="The synopsis retells this paper as if it were a film — the poster is painted from it."
              />
            </div>
            {film.filmTitle && <p className="mt-5 font-serif text-2xl italic leading-tight">{film.filmTitle}</p>}
            <p className="mt-3 max-w-[62ch] text-[15px] leading-[1.65] text-fg/85">{film.synopsis}</p>
          </section>
        )}

        <section aria-labelledby="authors-h" className={film ? "mt-10" : "mt-14"}>
          <h2 id="authors-h" className="border-b border-line pb-3 text-sm font-medium">
            Authors
          </h2>
          <ul className="-mx-5 mt-5 flex snap-x gap-5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:gap-x-6 sm:gap-y-6 sm:overflow-visible sm:px-0">
            {paper.authors.map((a, i) => {
              const prof = profiles.get(a.pid);
              // Every CHI author has a page; people who signed up get their profile.
              const href = prof ? `/u/${prof.id}` : isChi ? `/a/${a.pid}` : null;
              const body = (
                <>
                  <Avatar
                    name={a.name}
                    src={prof?.avatarUrl}
                    active={!!prof}
                    decorative
                    className="mx-auto h-14 w-14 text-sm transition-transform duration-200 group-hover:-translate-y-0.5 sm:h-16 sm:w-16"
                  />
                  <p
                    className={`mt-2 text-[13px] font-medium leading-tight ${
                      href ? "underline decoration-line underline-offset-[3px] transition-colors group-hover:decoration-fg" : ""
                    }`}
                  >
                    {a.name}
                  </p>
                  {a.aff && <p className="mt-1 text-[11px] leading-snug text-muted">{a.aff}</p>}
                </>
              );
              return (
                <li key={`${a.pid}-${i}`} className="w-28 shrink-0 snap-start text-center">
                  {href ? (
                    <Link href={href} className="group block">
                      {body}
                    </Link>
                  ) : (
                    body
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="abstract-h" className="mt-10">
          <h2 id="abstract-h" className="border-b border-line pb-3 text-sm font-medium">
            Abstract
          </h2>
          <p className="mt-5 max-w-[62ch] font-serif text-[17px] leading-[1.6] sm:text-lg">
            {paper.abstract || "No abstract available."}
          </p>
        </section>

        <section aria-labelledby="picks-h" className="mt-12">
          <div className="flex items-baseline justify-between border-b border-line pb-3">
            <h2 id="picks-h" className="text-sm font-medium">
              In Favorite Fours
            </h2>
            {pickers.length > 0 && (
              <Link
                href={`/paper/${paper.id}/picks`}
                className="inline-flex items-center gap-1 text-[13px] text-muted transition-colors hover:text-fg"
              >
                See as a list
                <IconChevronDown width={14} height={14} className="-rotate-90" />
              </Link>
            )}
          </div>
          {pickers.length ? (
            <ul className="-mx-5 mt-5 flex snap-x gap-5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:gap-x-6 sm:gap-y-6 sm:overflow-visible sm:px-0">
              {pickers.slice(0, SHOWN_PICKERS).map((p) => (
                <li key={p.listId} className="w-[88px] shrink-0 snap-start sm:w-24">
                  <PickerChip p={p} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-5 text-[15px] text-muted">
              No one has picked this paper yet.{" "}
              <Link href="/build" className="text-fg underline decoration-line underline-offset-4 hover:decoration-fg">
                Add it to yours
              </Link>
            </p>
          )}
        </section>

        <div className="mt-12">
          <BackLink href="/" label="Home" />
        </div>
      </article>
      <SiteFooter />
    </>
  );
}

function SessionInfo({
  session,
  siblings,
}: {
  session: NonNullable<ReturnType<typeof getSession>>;
  siblings: { id: string; title: string; authors: { name: string }[] }[];
}) {
  const head = (
    <>
      <span className="block text-[11px] font-medium uppercase tracking-[0.12em] text-faint">Session</span>
      <span className="mt-1 block text-[15px] font-medium leading-snug">{session.name}</span>
    </>
  );
  const meta = <SessionMeta session={session} className="mt-2" />;

  // Without other papers there is nothing to open: a plain card.
  if (!siblings.length) {
    return (
      <div className="rounded-xl border border-line px-4 py-3.5">
        {head}
        {meta}
      </div>
    );
  }
  return (
    <details className="group rounded-xl border border-line transition-colors open:bg-fg/[0.02]">
      <summary className="flex items-start justify-between gap-3 rounded-xl px-4 py-3.5 transition-colors hover:bg-fg/[0.03]">
        <span className="min-w-0">
          {head}
          {meta}
        </span>
        <span className="mt-5 flex shrink-0 items-center text-muted">
          <span className="sr-only">Show the other papers in this session</span>
          <IconChevronDown width={16} height={16} className="transition-transform duration-200 group-open:rotate-180" />
        </span>
      </summary>
      <ol className="border-t border-line px-2 py-2">
        {siblings.map((p) => (
          <li key={p.id}>
            <Link href={`/paper/${p.id}`} className="block rounded-lg px-2 py-2.5 transition-colors hover:bg-fg/[0.05]">
              <span className="block text-[14px] leading-snug">{p.title}</span>
              <span className="mt-0.5 block truncate text-[12px] text-muted">
                {p.authors.length > 2 ? `${p.authors[0].name} et al.` : p.authors.map((a) => a.name).join(" and ")}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </details>
  );
}
