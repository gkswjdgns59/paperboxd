"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { startNavProgress } from "./NavProgress";
import PosterFrame, { usePoster } from "./PosterFrame";
import { IconArrowUpRight, IconPlus, IconSwap, IconTrash } from "./icons";
import type { PaperSummary } from "@/lib/types";

const canHover = () => typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches;

function byline(p: PaperSummary) {
  const a = p.authors;
  return a.length > 2 ? `${a[0]} et al.` : a.join(" & ");
}

export function EmptySlot({ index, onAdd, disabled }: { index: number; onAdd: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onAdd}
      aria-label={`Add paper ${index + 1}`}
      data-slot-add
      className="flex aspect-[2/3] items-center justify-center rounded-[3px] border border-dashed border-fg/45 text-fg/60 transition-[border-color,color,transform] hover:border-fg/70 hover:text-fg/90 active:scale-[0.98] disabled:opacity-50"
    >
      <IconPlus />
    </button>
  );
}

/**
 * A chosen poster. Hover-capable screens: hovering reveals title + actions on
 * the poster itself. Touch screens: tapping opens the bottom sheet (onOpen).
 */
export function FilledSlot({
  paper,
  index,
  onOpen,
  onReplace,
  onRemove,
  generate = false,
}: {
  paper: PaperSummary;
  index: number;
  generate?: boolean;
  onOpen?: () => void;
  onReplace?: () => void;
  onRemove?: () => void;
}) {
  const router = useRouter();
  const href = `/paper/${paper.id}`;
  const editable = !!onReplace;
  const poster = usePoster(paper.id, generate);
  const synopsis = poster.status === "ready" ? poster.synopsis : null;

  return (
    <div className="group relative">
      <button
        type="button"
        className="block w-full rounded-[3px] text-left"
        aria-label={`${index + 1}. ${paper.title}`}
        data-slot={index}
        onClick={() => (canHover() || !onOpen ? (startNavProgress(href), router.push(href)) : onOpen())}
      >
        <PosterFrame paper={paper} poster={poster} />
      </button>

      {/* Hover layer (mouse only; also shown on keyboard focus) */}
      <div className="pointer-events-none absolute inset-0 hidden flex-col justify-end rounded-[3px] bg-black/80 p-3 text-white opacity-0 transition-opacity duration-200 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:flex">
        <p className="line-clamp-3 font-serif text-[15px] leading-snug">{paper.title}</p>
        <p className="mt-1 line-clamp-1 text-[11px] text-white/70">{byline(paper)}</p>
        {synopsis && <p className="mt-2 line-clamp-5 text-[12px] leading-[1.45] text-white/80">{synopsis}</p>}
        <div className="pointer-events-auto mt-3 flex gap-1">
          <HoverAction label="Details" href={href}>
            <IconArrowUpRight width={16} height={16} />
          </HoverAction>
          {editable && (
            <>
              <HoverAction label="Replace" onClick={onReplace}>
                <IconSwap width={16} height={16} />
              </HoverAction>
              <HoverAction label="Remove" onClick={onRemove}>
                <IconTrash width={16} height={16} />
              </HoverAction>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function HoverAction({
  label,
  href,
  onClick,
  children,
}: {
  label: string;
  href?: string;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  const cls =
    "flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white transition-[background-color,color,transform] hover:bg-white hover:text-black active:scale-90";
  return href ? (
    <Link href={href} aria-label={label} title={label} className={cls}>
      {children}
    </Link>
  ) : (
    <button type="button" aria-label={label} title={label} onClick={onClick} className={cls}>
      {children}
    </button>
  );
}
