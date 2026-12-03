"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

const START = "paperboxd:nav-start";
/** Give up if a page never arrives (e.g. a click that didn't navigate after all). */
const GIVE_UP_MS = 15_000;

/** Call with router.push's destination so the bar shows at once. */
export function startNavProgress(href: string) {
  if (isNewPage(href)) window.dispatchEvent(new Event(START));
}

/** Same-origin, different page: the kinds of URL a click or a search form will load. */
function isNewPage(href: string) {
  const url = new URL(href, window.location.href);
  return (
    url.origin === window.location.origin &&
    (url.pathname !== window.location.pathname || url.search !== window.location.search)
  );
}

function Bar() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const [state, setState] = useState<"idle" | "loading" | "done">("idle");

  // The new page is here.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- finishes the bar when the URL changes
    setState((s) => (s === "loading" ? "done" : s));
  }, [pathname, search]);

  useEffect(() => {
    if (state === "idle") return;
    const t = setTimeout(() => setState("idle"), state === "done" ? 500 : GIVE_UP_MS);
    return () => clearTimeout(t);
  }, [state]);

  useEffect(() => {
    const start = () => setState("loading");
    // Capture phase: runs before next/link handles the click.
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      if (isNewPage(a.href)) start();
    };
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      const action = form.getAttribute("action");
      if (!action || form.method.toLowerCase() !== "get") return;
      const url = new URL(action, window.location.href);
      url.search = new URLSearchParams(new FormData(form) as unknown as Record<string, string>).toString();
      if (isNewPage(url.href)) start();
    };
    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit, true);
    window.addEventListener(START, start);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit, true);
      window.removeEventListener(START, start);
    };
  }, []);

  return (
    <div className="nav-progress" data-state={state} aria-hidden>
      <span />
    </div>
  );
}

/** A thin bar along the top while the next page loads. */
export default function NavProgress() {
  return (
    <Suspense fallback={null}>
      <Bar />
    </Suspense>
  );
}
