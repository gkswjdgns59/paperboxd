import Link from "next/link";
import PosterFrame from "./PosterFrame";
import type { PublicList } from "@/lib/lists";
import type { PosterInfo } from "@/lib/posters";
import { SOURCE_LABEL } from "@/lib/types";

/** A public list in a feed: four small posters, then the owner's name. */
export default function ListCard({ list, posters }: { list: PublicList; posters: Record<string, PosterInfo> }) {
  return (
    <Link href={`/l/${list.id}`} className="group block">
      <div className="grid grid-cols-4 gap-1 transition-transform duration-300 group-hover:-translate-y-0.5">
        {list.papers.slice(0, 4).map((p) => (
          <PosterFrame key={p.id} paper={p} poster={posters[p.id] ?? { status: "none" }} />
        ))}
      </div>
      <p className="mt-2.5 flex items-baseline justify-between gap-3 text-[15px] font-medium leading-tight">
        <span className="truncate">{list.name}</span>
        <span className="shrink-0 text-[12px] font-normal text-muted">{SOURCE_LABEL[list.source]}</span>
      </p>
      {list.affiliation && <p className="mt-0.5 truncate text-[13px] text-muted">{list.affiliation}</p>}
    </Link>
  );
}
