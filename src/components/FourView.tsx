import Link from "next/link";
import BackLink from "./BackLink";
import CardStage from "./CardStage";
import ListCta from "./ListCta";
import { FilledSlot } from "./PosterSlot";
import { SOURCE_LABEL, firstName, type PaperSummary, type Source } from "@/lib/types";

/** Read-only Favorite Four card, used by shared links and public lists. */
export default function FourView({
  theme,
  name,
  papers,
  listId,
  profileId,
}: {
  listId?: string;
  /** The owner's profile, when the list belongs to one. */
  profileId?: string | null;
  theme: Source;
  name: string;
  papers: (PaperSummary | null)[];
}) {
  const first = firstName(name);
  return (
    <CardStage
      theme={theme}
      title={first ? `${first}’s Favorite Four` : "Favorite Four"}
      right={<span className="source-label text-sm text-muted">{SOURCE_LABEL[theme]}</span>}
      top={<BackLink href="/explore" label="Explore" />}
      bottom={
        <div className="flex items-center gap-2">
          {profileId && (
            <Link
              href={`/u/${profileId}`}
              className="whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-medium transition-colors hover:bg-fg/[0.08]"
            >
              View profile
            </Link>
          )}
          <ListCta listId={listId} source={theme} />
        </div>
      }
    >
      <div className="four-grid">
        {[0, 1, 2, 3].map((i) => {
          const p = papers[i];
          return p ? (
            <FilledSlot key={i} paper={p} index={i} />
          ) : (
            <div key={i} className="aspect-[2/3] rounded-[3px] border border-dashed border-fg/15" />
          );
        })}
      </div>
    </CardStage>
  );
}
