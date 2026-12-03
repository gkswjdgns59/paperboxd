"use client";

import { useEffect, useId, useRef, useState } from "react";
import { IconCheck } from "./icons";
import type { AuthorEntry } from "@/lib/types";

/** Bordered input used on full forms (edit profile). */
export const FORM_INPUT =
  "w-full rounded-xl border border-field bg-raised px-3.5 py-2.5 text-[16px] outline-none transition-colors placeholder:text-faint hover:border-fg/60 focus:border-fg focus-visible:outline-none";

export type NameValue = { name: string; affiliation: string; authorPid: string | null };

/**
 * Name + affiliation. Typing a name suggests CHI '27 authors (CHI '26 data for
 * now) with their affiliation; picking one fills the affiliation. Picking is
 * optional — anyone can just type a name.
 */
export default function NameFields({
  value,
  onChange,
  nameRef,
  size = "lg",
}: {
  value: NameValue;
  onChange: (v: NameValue) => void;
  nameRef?: React.RefObject<HTMLInputElement | null>;
  size?: "lg" | "md";
}) {
  const form = size === "md";
  const listId = useId();
  const [results, setResults] = useState<AuthorEntry[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [typed, setTyped] = useState(false);
  const blurTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // The affiliation we filled in from a picked author (cleared again if the name changes).
  const autoAff = useRef<string | null>(null);

  // Suggest authors only after the person starts typing.
  useEffect(() => {
    const q = value.name.trim();
    if (!typed || q.length < 2 || value.authorPid) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- clear suggestions
      setResults([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/authors?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const json = (await res.json()) as { results: AuthorEntry[] };
        setResults(json.results ?? []);
        setActive(-1);
        setOpen(true);
      } catch {
        /* aborted or offline: no suggestions */
      }
    }, 150);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [value.name, value.authorPid, typed]);

  function pick(a: AuthorEntry) {
    autoAff.current = a.aff || null;
    onChange({ name: a.name, affiliation: a.aff || value.affiliation, authorPid: a.pid });
    setOpen(false);
    setResults([]);
  }

  const showList = open && results.length > 0;

  return (
    <div>
      {form && (
        <label htmlFor={`${listId}-name`} className="mb-1.5 block text-[13px] font-medium">
          Name
        </label>
      )}
      <div className="relative">
        <input
          id={`${listId}-name`}
          ref={nameRef}
          name="name"
          value={value.name}
          onChange={(e) => {
            setTyped(true);
            // Editing the name un-links the picked author, and drops the affiliation that came with it.
            const filled = autoAff.current !== null && value.affiliation === autoAff.current;
            autoAff.current = null;
            onChange({ ...value, name: e.target.value, authorPid: null, affiliation: filled ? "" : value.affiliation });
          }}
          onKeyDown={(e) => {
            if (!showList) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((i) => Math.min(results.length - 1, i + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(-1, i - 1));
            } else if (e.key === "Enter" && active >= 0) {
              e.preventDefault();
              pick(results[active]);
            } else if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              setOpen(false);
            }
          }}
          onFocus={() => results.length && setOpen(true)}
          onBlur={() => {
            blurTimer.current = setTimeout(() => setOpen(false), 120);
          }}
          placeholder="Your name, as on your papers"
          aria-label={form ? undefined : "Your name"}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showList}
          aria-controls={listId}
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          required
          maxLength={60}
          className={`${form ? FORM_INPUT : "w-full border-b border-field bg-transparent py-3 font-serif text-xl outline-none placeholder:text-faint focus:border-fg focus-visible:outline-none"} ${
            value.authorPid ? "pr-32" : ""
          }`}
        />
        {value.authorPid && (
          <span className={`pointer-events-none absolute top-1/2 ${form ? "right-3" : "right-0"} flex -translate-y-1/2 items-center gap-1 rounded-full bg-fg/[0.06] px-2 py-0.5 text-[11px] font-medium text-fg`}>
            <IconCheck width={12} height={12} />
            CHI ’27 author
          </span>
        )}
      </div>

      <ul
        id={listId}
        role="listbox"
        aria-label="CHI ’27 authors"
        hidden={!showList}
        className="mt-1 rounded-xl border border-line bg-raised py-1 shadow-sm sm:max-h-60 sm:overflow-y-auto sm:overscroll-contain"
      >
        {results.map((a, i) => (
          <li
            key={a.pid}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              clearTimeout(blurTimer.current);
              pick(a);
            }}
            onMouseEnter={() => setActive(i)}
            className={`flex cursor-pointer items-baseline justify-between gap-3 px-3 py-2 ${i === active ? "bg-fg/[0.06]" : ""}`}
          >
            <span className="min-w-0">
              <span className="block truncate text-[15px] font-medium">{a.name}</span>
              {a.aff && <span className="block truncate text-[12px] text-muted">{a.aff}</span>}
            </span>
          </li>
        ))}
      </ul>
      {typed && !value.authorPid && value.name.trim().length >= 2 && (
        <p className="mt-1.5 text-[12px] text-faint">
          {results.length ? "Pick yourself if you’re a CHI ’27 author, or just keep typing." : "Not a CHI ’27 author? Just type your name."}
        </p>
      )}

      {form && (
        <label htmlFor={`${listId}-aff`} className="mb-1.5 mt-5 block text-[13px] font-medium">
          Affiliation <span className="font-normal text-faint">(optional)</span>
        </label>
      )}
      <input
        id={`${listId}-aff`}
        name="affiliation"
        value={value.affiliation}
        onChange={(e) => onChange({ ...value, affiliation: e.target.value })}
        placeholder={form ? "" : "Affiliation (optional)"}
        aria-label={form ? undefined : "Affiliation (optional)"}
        autoComplete="organization"
        maxLength={120}
        className={form ? FORM_INPUT : "mt-1 w-full border-b border-field bg-transparent py-3 text-[16px] outline-none placeholder:text-faint focus:border-fg focus-visible:outline-none"}
      />
    </div>
  );
}
