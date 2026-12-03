"use client";

import { useEffect, useState } from "react";
import TextPoster from "./TextPoster";
import type { PaperSummary } from "@/lib/types";

export type PosterState =
  | { status: "none" | "generating" | "failed" | "limited" }
  | {
      status: "ready";
      url: string;
      alt: string;
      genre: string | null;
      filmTitle: string | null;
      synopsis: string | null;
    };

const POLL_MS = 4000;
const MAX_WAIT_MS = 4 * 60_000;

/**
 * Text poster first; swaps in the AI film poster once it exists.
 * `generate` asks the server to make one when there is none yet.
 */
export function usePoster(paperId: string | undefined, generate: boolean): PosterState {
  const [state, setState] = useState<PosterState>({ status: "none" });

  useEffect(() => {
    if (!paperId) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();

    async function get(): Promise<PosterState> {
      const r = await fetch(`/api/poster?id=${encodeURIComponent(paperId!)}`, { cache: "no-store" });
      return r.ok ? r.json() : { status: "none" };
    }

    async function poll() {
      if (cancelled) return;
      const s = await get().catch(() => ({ status: "none" }) as PosterState);
      if (cancelled) return;
      setState(s);
      if (s.status === "generating" && Date.now() - started < MAX_WAIT_MS) timer = setTimeout(poll, POLL_MS);
    }

    (async () => {
      const first = await get().catch(() => ({ status: "none" }) as PosterState);
      if (cancelled) return;
      setState(first);
      if (first.status === "generating") {
        timer = setTimeout(poll, POLL_MS);
      } else if (generate && (first.status === "none" || first.status === "failed")) {
        const r = await fetch("/api/poster", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: paperId }),
        }).catch(() => null);
        const s: PosterState = r ? await r.json().catch(() => ({ status: "failed" })) : { status: "failed" };
        if (cancelled) return;
        setState(s);
        if (s.status === "generating") timer = setTimeout(poll, POLL_MS);
      }
    })();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [paperId, generate]);

  return state;
}

export default function PosterFrame({
  paper,
  generate = false,
  poster: given,
  className = "",
}: {
  paper: PaperSummary;
  generate?: boolean;
  /** Pass when the parent already tracks the poster (avoids a second fetch). */
  poster?: PosterState;
  className?: string;
}) {
  const own = usePoster(given ? undefined : paper.id, generate);
  const poster = given ?? own;
  const [loaded, setLoaded] = useState(false);

  return (
    <div className={`relative overflow-hidden rounded-[3px] ring-1 ring-black/5 ${className}`}>
      <TextPoster id={paper.id} title={paper.title} authors={paper.authors} venue={paper.venue} year={paper.year} />

      {poster.status === "ready" && (
        // eslint-disable-next-line @next/next/no-img-element -- generated poster from Supabase Storage
        <img
          src={poster.url}
          alt={poster.alt}
          crossOrigin="anonymous"
          onLoad={() => setLoaded(true)}
          // Server-rendered images can finish loading before React attaches onLoad.
          ref={(img) => {
            if (img?.complete && img.naturalWidth > 0 && !loaded) setLoaded(true);
          }}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {poster.status === "generating" && (
        <div className="absolute right-[6%] top-[4%] rounded-full bg-black/55 p-1.5" role="status">
          <span
            className="block h-3.5 w-3.5 rounded-full border-[1.5px] border-white/30 border-t-white motion-safe:animate-spin"
            aria-hidden
          />
          <span className="sr-only">Making the film poster…</span>
        </div>
      )}
    </div>
  );
}
