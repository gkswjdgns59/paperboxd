import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import ListCard from "@/components/ListCard";
import SiteFooter from "@/components/SiteFooter";
import { IconSearch } from "@/components/icons";
import { recentLists } from "@/lib/lists";
import { readPosters } from "@/lib/posters";

export const metadata: Metadata = { title: "Explore · Paperboxd" };

export default async function Explore(props: PageProps<"/explore">) {
  const sp = await props.searchParams;
  const q = (Array.isArray(sp.q) ? sp.q[0] : sp.q)?.trim().slice(0, 60) ?? "";
  const lists = await recentLists(48, q);
  const posters = await readPosters(lists.flatMap((l) => l.papers.map((p) => p.id)));

  return (
    <>
      <div className="mx-auto w-full max-w-5xl px-5 pt-10 sm:pt-14">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <h1 className="font-serif text-[36px] leading-none tracking-[-0.015em] sm:text-[44px]">Explore</h1>
          <Form action="/explore" role="search" className="flex items-center gap-2 border-b border-field focus-within:border-fg sm:w-72">
            <IconSearch className="shrink-0 text-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Search people or affiliations"
              aria-label="Search Favorite Fours by name or affiliation"
              className="w-full bg-transparent py-2.5 text-[15px] outline-none placeholder:text-faint focus-visible:outline-none"
            />
          </Form>
        </div>

        {lists.length ? (
          <ul className="mt-8 grid grid-cols-1 gap-x-6 gap-y-9 min-[480px]:grid-cols-2 lg:grid-cols-3">
            {lists.map((l) => (
              <li key={l.id}>
                <ListCard list={l} posters={posters} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-10 text-[15px] text-muted">
            {q ? "No lists match." : "No public lists yet."}{" "}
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
