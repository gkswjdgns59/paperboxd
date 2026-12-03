import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Avatar from "@/components/Avatar";
import BackLink from "@/components/BackLink";
import Participation, { participationOf } from "@/components/Participation";
import SiteFooter from "@/components/SiteFooter";
import { getAuthor } from "@/lib/papers";
import { readPosters } from "@/lib/posters";
import { profileForAuthor } from "@/lib/profiles";
import { firstName } from "@/lib/types";

export async function generateMetadata(props: PageProps<"/a/[pid]">): Promise<Metadata> {
  const a = getAuthor(decodeURIComponent((await props.params).pid));
  return { title: a ? `${a.name} · Paperboxd` : "Author not found · Paperboxd" };
}

/** A CHI '27 author who hasn't signed up: programme details only. */
export default async function AuthorPage(props: PageProps<"/a/[pid]">) {
  const pid = decodeURIComponent((await props.params).pid);
  const author = getAuthor(pid);
  if (!author) notFound();
  const profile = await profileForAuthor(pid);
  if (profile) redirect(`/u/${profile.id}`);
  const posters = await readPosters(participationOf(pid).papers.map((p) => p.id));

  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-5 pt-5 sm:pt-8">
        <BackLink href="/" label="Home" />
        <header className="mt-6 flex items-center gap-5 sm:mt-8 sm:gap-7">
          <Avatar name={author.name} active={false} className="h-20 w-20 text-2xl sm:h-28 sm:w-28 sm:text-3xl" />
          <div className="min-w-0">
            <h1 className="font-serif text-[30px] leading-[1.05] tracking-[-0.015em] sm:text-[44px]">{author.name}</h1>
            {author.aff && <p className="mt-1.5 text-[15px] text-muted">{author.aff}</p>}
          </div>
        </header>

        <section aria-labelledby="four-h" className="mt-12">
          <h2 id="four-h" className="border-b border-line pb-3 text-sm font-medium">
            Favorite Four
          </h2>
          <p className="mt-5 text-[15px] text-muted">{firstName(author.name)} hasn’t signed up for Paperboxd yet.</p>
        </section>

        <Participation pid={pid} posters={posters} />
      </div>
      <SiteFooter />
    </>
  );
}
