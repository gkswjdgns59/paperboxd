import Link from "next/link";
import { Fragment } from "react";
import PosterFrame from "./PosterFrame";
import SessionMeta from "./SessionMeta";
import { getSession, papersByAuthor, sessionsChairedBy } from "@/lib/papers";
import type { PosterInfo } from "@/lib/posters";
import { toSummary } from "@/lib/types";

/** Everything a person does at CHI '27: their papers (with sessions) and the sessions they chair. */
export function participationOf(pid: string) {
  const papers = papersByAuthor(pid).sort(
    (a, b) => (getSession(a.sessionId)?.start ?? 0) - (getSession(b.sessionId)?.start ?? 0),
  );
  const chaired = sessionsChairedBy(pid).sort((a, b) => (a.start ?? 0) - (b.start ?? 0));
  return { papers, chaired };
}

export default function Participation({
  pid,
  posters,
}: {
  pid: string;
  posters: Record<string, PosterInfo>;
}) {
  const { papers, chaired } = participationOf(pid);
  if (!papers.length && !chaired.length) return null;

  return (
    <section aria-labelledby="chi-h" className="mt-14">
      <h2 id="chi-h" className="border-b border-line pb-3 text-sm font-medium">
        At CHI ’27
      </h2>
      <ol className="divide-y divide-line">
        {papers.map((p) => {
          const s = getSession(p.sessionId);
          return (
            <li key={p.id}>
              <Link href={`/paper/${p.id}`} className="group flex gap-4 py-5 sm:gap-5">
                <div className="w-16 shrink-0 transition-transform duration-300 group-hover:-translate-y-0.5 sm:w-20">
                  <PosterFrame paper={toSummary(p)} poster={posters[p.id] ?? { status: "none" }} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-[17px] leading-snug group-hover:underline group-hover:decoration-line group-hover:underline-offset-4 sm:text-lg">
                    {p.title}
                  </p>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                    {p.authors.map((a, i) => (
                      <Fragment key={`${a.pid}-${i}`}>
                        {i > 0 && ", "}
                        {a.pid === pid ? <strong className="font-semibold text-fg">{a.name}</strong> : a.name}
                      </Fragment>
                    ))}
                  </p>
                  {s && (
                    <div className="mt-2.5">
                      <p className="text-[13px] font-medium">{s.name}</p>
                      <SessionMeta session={s} className="mt-1" />
                    </div>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
        {chaired.map((s) => (
          <li key={s.id} className="py-5">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-faint">Session chair</p>
            <p className="mt-1 font-serif text-[17px] leading-snug sm:text-lg">{s.name}</p>
            <SessionMeta session={s} className="mt-1.5" />
          </li>
        ))}
      </ol>
    </section>
  );
}
