import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Avatar from "@/components/Avatar";
import BackLink from "@/components/BackLink";
import { pickerHref } from "@/components/Pickers";
import SiteFooter from "@/components/SiteFooter";
import { getPaper } from "@/lib/get-paper";
import { pickersOf } from "@/lib/profiles";

export async function generateMetadata(props: PageProps<"/paper/[id]/picks">): Promise<Metadata> {
  const paper = await getPaper(decodeURIComponent((await props.params).id));
  return { title: paper ? `Picked by · ${paper.title} · Paperboxd` : "Paper not found · Paperboxd" };
}

export default async function PicksPage(props: PageProps<"/paper/[id]/picks">) {
  const paper = await getPaper(decodeURIComponent((await props.params).id));
  if (!paper) notFound();
  const pickers = await pickersOf(paper.id);

  return (
    <>
      <div className="mx-auto w-full max-w-2xl px-5 pt-5 sm:pt-8">
        <BackLink href={`/paper/${paper.id}`} label={paper.title} />
        <h1 className="mt-6 font-serif text-[32px] leading-none tracking-[-0.015em] sm:text-[40px]">Picked by</h1>
        <p className="mt-3 text-[15px] text-muted">
          People who put{" "}
          <Link href={`/paper/${paper.id}`} className="text-fg underline decoration-line underline-offset-4 hover:decoration-fg">
            {paper.title}
          </Link>{" "}
          in their public Favorite Four.
        </p>

        {pickers.length ? (
          <ul className="mt-8 divide-y divide-line border-y border-line">
            {pickers.map((p) => {
              const name = p.profile?.name ?? p.name;
              const aff = p.profile ? p.profile.affiliation : p.affiliation;
              return (
                <li key={p.listId}>
                  <Link href={pickerHref(p)} className="group flex items-center gap-4 py-3.5">
                    <Avatar name={name} src={p.profile?.avatarUrl} decorative className="h-11 w-11 text-[13px]" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[15px] font-medium group-hover:underline group-hover:decoration-line group-hover:underline-offset-4">
                        {name}
                      </span>
                      {aff && <span className="block truncate text-[13px] text-muted">{aff}</span>}
                    </span>
                    <span aria-hidden className="text-muted transition-transform group-hover:translate-x-0.5">
                      →
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-10 text-[15px] text-muted">No one has picked this paper yet.</p>
        )}
      </div>
      <SiteFooter />
    </>
  );
}
