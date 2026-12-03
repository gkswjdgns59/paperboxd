"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import PosterFrame, { type PosterState } from "./PosterFrame";
import { IconChevronDown, IconPencil } from "./icons";
import { useProfile } from "@/lib/profile";
import { SOURCE_LABEL, type PaperSummary, type Source } from "@/lib/types";

/** Renders `children` only for the person who owns this profile (on this browser). */
export function OwnerOnly({ id, children, fallback = null }: { id: string; children: ReactNode; fallback?: ReactNode }) {
  const me = useProfile();
  return <>{me?.id === id ? children : fallback}</>;
}

export function EditProfileButton({ id }: { id: string }) {
  return (
    <OwnerOnly id={id}>
      <Link
        href={`/u/${id}/edit`}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-[13px] font-medium transition-[background-color,border-color,transform] hover:border-fg/40 hover:bg-fg/[0.04] active:scale-[0.97]"
      >
        <IconPencil width={15} height={15} />
        Edit profile
      </Link>
    </OwnerOnly>
  );
}

type L = { id: string; papers: PaperSummary[] } | null;

/** The profile's Favorite Four. A dropdown appears only when both collections exist; CHI '27 first. */
export function ProfileFour({
  profileId,
  firstName,
  lists,
  posters,
}: {
  profileId: string;
  firstName: string;
  lists: Record<Source, L>;
  posters: Record<string, PosterState>;
}) {
  const [source, setSource] = useState<Source>(lists.chi ? "chi" : "all");
  const both = !!lists.chi && !!lists.all;
  const list = lists[source];

  return (
    <section aria-labelledby="four-h" className="mt-12">
      <div className="flex items-center justify-between gap-3 border-b border-line pb-3">
        <h2 id="four-h" className="text-sm font-medium">
          Favorite Four
        </h2>
        {both ? (
          <label className="relative inline-flex items-center gap-1 rounded-full px-2 py-1 text-[13px] text-muted transition-colors hover:bg-fg/[0.05] hover:text-fg">
            <span aria-hidden>{SOURCE_LABEL[source]}</span>
            <IconChevronDown width={14} height={14} aria-hidden />
            <select
              aria-label="Which Favorite Four"
              value={source}
              onChange={(e) => setSource(e.target.value as Source)}
              className="absolute inset-0 opacity-0"
            >
              <option value="chi">{SOURCE_LABEL.chi}</option>
              <option value="all">{SOURCE_LABEL.all}</option>
            </select>
          </label>
        ) : list ? (
          <span className="text-[13px] text-muted">{SOURCE_LABEL[source]}</span>
        ) : null}
      </div>

      {list ? (
        <>
          <ul className="mt-5 grid grid-cols-4 gap-2.5 sm:gap-4">
            {list.papers.slice(0, 4).map((p) => (
              <li key={p.id}>
                <Link href={`/paper/${p.id}`} className="group block">
                  <div className="transition-transform duration-300 group-hover:-translate-y-1">
                    <PosterFrame paper={p} poster={posters[p.id] ?? { status: "none" }} />
                  </div>
                  <p className="mt-2 line-clamp-2 text-[12px] leading-snug text-muted group-hover:text-fg sm:text-[13px]">
                    {p.title}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
          <Link
            href={`/l/${list.id}`}
            className="mt-4 inline-block text-[13px] text-muted underline decoration-line underline-offset-4 transition-colors hover:text-fg hover:decoration-fg"
          >
            Open as a card
          </Link>
        </>
      ) : (
        <OwnerOnly
          id={profileId}
          fallback={<p className="mt-5 text-[15px] text-muted">{firstName} hasn’t shared a Favorite Four yet.</p>}
        >
          <p className="mt-5 text-[15px] text-muted">
            You haven’t shared a Favorite Four yet.{" "}
            <Link href="/build" className="text-fg underline decoration-line underline-offset-4 hover:decoration-fg">
              Make yours
            </Link>
          </p>
        </OwnerOnly>
      )}
    </section>
  );
}
