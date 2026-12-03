"use client";

import { useEffect, useState } from "react";
import { IconArrowUp } from "./icons";

/** Floating "back to top" button, shown once a page has been scrolled down. */
export default function ScrollTop() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 480);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      aria-label="Back to top"
      title="Back to top"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      onClick={() => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
        document.getElementById("main")?.focus({ preventScroll: true });
      }}
      className={`fixed bottom-5 right-4 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-raised/95 text-fg shadow-[0_4px_16px_rgba(0,0,0,.10)] backdrop-blur transition-[opacity,transform,background-color] duration-200 hover:bg-raised active:scale-90 sm:bottom-7 sm:right-6 ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"
      }`}
    >
      <IconArrowUp />
    </button>
  );
}
