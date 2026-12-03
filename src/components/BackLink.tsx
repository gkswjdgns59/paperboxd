"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { IconArrowLeft } from "./icons";

// A small in-tab history (sessionStorage) so "back" links can say where they go.
type Entry = { path: string; title: string };
const KEY = "paperboxd:nav";
const EVENT = "paperboxd:nav";

function read(): Entry[] {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "[]") as Entry[];
  } catch {
    return [];
  }
}
function write(stack: Entry[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(stack.slice(-30)));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}

const cleanTitle = (t: string) => t.replace(/\s*·\s*Paperboxd\s*$/, "").trim();

/** Mounted once in the layout: records each page as the user moves around. */
export function NavTracker() {
  const pathname = usePathname();
  useEffect(() => {
    const path = pathname + window.location.search;
    const stack = read();
    const top = stack[stack.length - 1];
    if (top?.path === path) {
      /* reload: nothing to do */
    } else if (stack[stack.length - 2]?.path === path) stack.pop(); // went back
    else stack.push({ path, title: "" });
    write(stack);
    // The new page's <title> is set a moment after navigation.
    const t = setTimeout(() => {
      const s = read();
      const cur = s[s.length - 1];
      if (cur?.path === path) {
        cur.title = cleanTitle(document.title);
        write(s);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [pathname]);
  return null;
}

const STATIC: Record<string, string> = {
  "/": "Home",
  "/explore": "Explore",
  "/popular": "Popular",
  "/build": "My Favorite Four",
  "/f": "Favorite Four",
};

function labelFor(e: Entry) {
  const base = e.path.split("?")[0];
  return STATIC[base] ?? (e.title || "previous page");
}

/**
 * "← Back to …". Goes back in history when the previous page is known (keeping
 * scroll position), otherwise to `href`.
 */
export default function BackLink({
  href,
  label,
  className = "",
}: {
  /** Where to go when there is no previous page (e.g. opened from a shared link). */
  href: string;
  label: string;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [prev, setPrev] = useState<Entry | null>(null);

  useEffect(() => {
    const update = () => {
      const s = read();
      const here = pathname + window.location.search;
      const i = s[s.length - 1]?.path === here ? s.length - 2 : s.length - 1;
      const p = s[i];
      setPrev(p && p.path !== here ? p : null);
    };
    update();
    window.addEventListener(EVENT, update);
    return () => window.removeEventListener(EVENT, update);
  }, [pathname]);

  const text = prev ? labelFor(prev) : label;
  return (
    <Link
      href={prev?.path ?? href}
      onClick={(e) => {
        if (!prev || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        router.back();
      }}
      className={`group inline-flex max-w-full items-center gap-1.5 rounded-full py-1 pr-2 text-[13px] text-muted transition-colors hover:text-fg ${className}`}
    >
      <IconArrowLeft width={16} height={16} className="shrink-0 transition-transform group-hover:-translate-x-0.5" />
      <span className="truncate">
        <span className="sr-only">Back to </span>
        {text}
      </span>
    </Link>
  );
}
