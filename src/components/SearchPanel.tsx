"use client";

import { useEffect, useId, useRef, useState } from "react";
import Panel from "./Panel";
import { Bone } from "./Skeleton";
import { IconSearch } from "./icons";
import type { PaperSummary, Source } from "@/lib/types";

export default function SearchPanel({
  open,
  source,
  excludeIds,
  onPick,
  onClose,
}: {
  open: boolean;
  source: Source;
  excludeIds: string[];
  onPick: (p: PaperSummary) => void;
  onClose: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<PaperSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);

  // Track the visible height above the on-screen keyboard so results stay in view.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!open || !vv) return;
    const root = document.documentElement;
    const set = () => root.style.setProperty("--vvh", `${vv.height}px`);
    set();
    vv.addEventListener("resize", set);
    return () => {
      vv.removeEventListener("resize", set);
      root.style.removeProperty("--vvh");
    };
  }, [open]);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clear results for short queries
      setResults([]);
      setLoading(false);
      return;
    }
    // Show the placeholder rows as soon as the person types, not after the debounce.
    setLoading(true);
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?source=${source}&q=${encodeURIComponent(term)}`, { signal: ctrl.signal });
        const json = (await res.json()) as { results: PaperSummary[]; error?: string };
        setResults(json.results ?? []);
        setFailed(!!json.error);
        setActive(json.results?.length ? 0 : -1);
        setLoading(false);
      } catch (e) {
        // A newer query has taken over and owns the loading state.
        if ((e as Error).name === "AbortError") return;
        setFailed(true);
        setLoading(false);
      }
    }, 200);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, source]);

  function close() {
    setQ("");
    setResults([]);
    onClose();
  }

  function choose(p: PaperSummary) {
    if (excludeIds.includes(p.id)) return;
    onPick(p);
    setQ("");
    setResults([]);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault();
      choose(results[active]);
    }
  }

  const empty = q.trim().length >= 2 && !loading && results.length === 0;

  return (
    <Panel open={open} onClose={close} label="Find a paper" initialFocus={inputRef} top>
      <div className="flex items-center gap-3 px-5 py-4">
        <IconSearch className={`shrink-0 text-muted ${loading ? "motion-safe:animate-pulse" : ""}`} />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label={source === "chi" ? "Search CHI ’27 papers" : "Search all papers"}
          aria-expanded={results.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          placeholder={source === "chi" ? "Search CHI ’27" : "Search all papers"}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKeyDown}
          autoComplete="off"
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-faint focus-visible:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
      </div>

      {loading && results.length === 0 && (
        <div role="status" className="border-t border-line px-2 py-2">
          <span className="sr-only">Searching…</span>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="px-3 py-2.5">
              <Bone className={`h-3.5 rounded ${i % 2 ? "w-3/4" : "w-11/12"}`} />
              <Bone className="mt-2 h-3 w-2/5 rounded" />
            </div>
          ))}
        </div>
      )}

      {(results.length > 0 || empty) && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Results"
          className="max-h-[calc(var(--vvh,60svh)-5.5rem)] overflow-y-auto border-t border-line px-2 py-2 sm:max-h-[min(60dvh,26rem)]"
        >
          {empty && (
            <li className="px-3 py-3 text-sm text-muted">{failed ? "Search is unavailable right now." : "No matches."}</li>
          )}
          {results.map((p, i) => {
            const taken = excludeIds.includes(p.id);
            return (
              <li
                key={p.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                aria-disabled={taken}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(p)}
                className={`cursor-pointer rounded-lg px-3 py-2.5 ${i === active ? "bg-fg/[0.05]" : ""} ${taken ? "cursor-default opacity-35" : ""}`}
              >
                <div className="text-[15px] leading-snug">{p.title}</div>
                <div className="mt-0.5 line-clamp-1 text-[13px] text-muted">
                  {p.authors.slice(0, 3).join(", ")}
                  {p.authors.length > 3 ? " et al." : ""}
                  {source === "all" && p.year ? ` · ${p.year}` : ""}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
