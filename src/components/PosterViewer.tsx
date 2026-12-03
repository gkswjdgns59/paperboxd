"use client";

/* eslint-disable @next/next/no-img-element -- generated poster from Supabase Storage */

import { useEffect, useRef, useState } from "react";
import PosterFrame, { usePoster } from "./PosterFrame";
import TextPoster from "./TextPoster";
import { IconClose, IconDownload, IconZoomIn } from "./icons";
import type { PaperSummary } from "@/lib/types";

const slug = (s: string) =>
  s
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .toLowerCase()
    .slice(0, 60) || "poster";

/**
 * The paper page's poster. Hovering (or focusing) shows "enlarge" and
 * "download"; enlarge opens it full-screen — click outside, × or Esc to close.
 */
export default function PosterViewer({ paper }: { paper: PaperSummary }) {
  const poster = usePoster(paper.id, false);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const ready = poster.status === "ready" ? poster : null;
  const name = slug(ready?.filmTitle || paper.title);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      closeRef.current?.focus();
    } else if (!open && d.open) d.close();
  }, [open]);

  async function download() {
    if (ready) {
      // Supabase serves the file as an attachment with this name.
      const ext = new URL(ready.url).pathname.split(".").pop() || "webp";
      const a = document.createElement("a");
      a.href = `${ready.url}${ready.url.includes("?") ? "&" : "?"}download=${encodeURIComponent(`${name}.${ext}`)}`;
      a.click();
      return;
    }
    // Typographic poster: render it to an image.
    const node = frameRef.current;
    if (!node || saving) return;
    setSaving(true);
    try {
      const { toPng } = await import("html-to-image");
      const a = document.createElement("a");
      a.href = await toPng(node, { pixelRatio: 4 });
      a.download = `${name}.png`;
      a.click();
    } finally {
      setSaving(false);
    }
  }

  const btn =
    "flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-[background-color,transform] hover:bg-black/80 active:scale-90";

  return (
    <>
      <div className="group relative">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Enlarge poster"
          className="block w-full cursor-zoom-in rounded-[3px]"
        >
          <div ref={frameRef}>
            <PosterFrame paper={paper} poster={poster} />
          </div>
        </button>
        <div className="absolute right-2 top-2 hidden gap-1.5 opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:flex">
          <button type="button" onClick={() => setOpen(true)} aria-label="Enlarge poster" title="Enlarge" className={btn}>
            <IconZoomIn width={17} height={17} />
          </button>
          <button
            type="button"
            onClick={download}
            aria-label="Download poster"
            title="Download"
            disabled={saving}
            className={btn}
          >
            {saving ? (
              <span className="block h-4 w-4 rounded-full border-[1.5px] border-white/30 border-t-white motion-safe:animate-spin" aria-hidden />
            ) : (
              <IconDownload width={17} height={17} />
            )}
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-label={`Poster: ${paper.title}`}
        onClose={() => setOpen(false)}
        onClick={(e) => {
          // Anything but the poster itself and the buttons closes it.
          if (!(e.target as HTMLElement).closest("[data-keep-open]")) setOpen(false);
        }}
        className="m-0 h-full max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-black/85 backdrop:backdrop-blur-sm"
      >
        <div className="flex h-full w-full cursor-zoom-out items-center justify-center p-4 sm:p-10">
          <div data-keep-open className="relative cursor-default" style={{ width: "min(92vw, calc((100dvh - 6rem) * 2 / 3))" }}>
            {ready ? (
              <img src={ready.url} alt={ready.alt} className="block aspect-[2/3] w-full rounded-[4px] object-cover shadow-2xl" />
            ) : (
              <div className="overflow-hidden rounded-[4px] shadow-2xl">
                <TextPoster id={paper.id} title={paper.title} authors={paper.authors} venue={paper.venue} year={paper.year} />
              </div>
            )}
          </div>
        </div>
        <div data-keep-open className="fixed right-3 top-3 flex gap-2 sm:right-5 sm:top-5">
          <button type="button" onClick={download} aria-label="Download poster" title="Download" className={`${btn} h-11 w-11 bg-white/10`}>
            <IconDownload />
          </button>
          <button
            ref={closeRef}
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            title="Close (Esc)"
            className={`${btn} h-11 w-11 bg-white/10`}
          >
            <IconClose />
          </button>
        </div>
      </dialog>
    </>
  );
}
