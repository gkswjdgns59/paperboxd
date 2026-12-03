"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { startNavProgress } from "./NavProgress";
import Panel from "./Panel";
import { LogoMark } from "./Logo";
import { IconAlert, IconClose } from "./icons";
import { requestSignIn, useProfile } from "@/lib/profile";

const KEY = "paperboxd:welcomed";

/** First-visit hello. Never shown to people signed in on this browser; once per visit otherwise. */
export default function Welcome() {
  const profile = useProfile();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Not over sign-in links from another device.
    if (profile || window.location.pathname.startsWith("/link")) return;
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1";
    } catch {
      /* ignore */
    }
    if (seen) return;
    const t = setTimeout(() => setOpen(true), 350);
    return () => clearTimeout(t);
  }, [profile]);

  // Signing in (from anywhere) closes it for good.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- follow the sign-in state
    if (profile) setOpen(false);
  }, [profile]);

  function close() {
    setOpen(false);
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* ignore */
    }
  }

  return (
    <Panel open={open} onClose={close} label="Welcome to Paperboxd" center initialFocus={titleRef}>
      <div className="relative px-6 pb-6 pt-7 sm:px-7">
        <button
          type="button"
          onClick={close}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-fg/[0.06] hover:text-fg"
        >
          <IconClose width={18} height={18} />
        </button>
        <LogoMark className="h-12 w-auto" />
        <h2 ref={titleRef} tabIndex={-1} className="mt-4 font-serif text-[30px] leading-[1.05] tracking-[-0.015em] outline-none">
          Hi, I’m Paperboxd.
        </h2>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Pick the four CHI ’27 papers you loved the most — or are most excited about — and share them as your Favorite Four.
        </p>
        <p className="mt-4 flex gap-1.5 text-[12px] leading-snug text-faint">
          <IconAlert width={14} height={14} className="mt-px shrink-0" />
          <span>CHI ’27 papers aren’t published yet, so CHI ’26 papers stand in for now.</span>
        </p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => {
              close();
              requestSignIn();
            }}
            className="rounded-full px-4 py-2.5 text-sm font-medium text-fg transition-colors hover:bg-fg/[0.06]"
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => {
              close();
              startNavProgress("/build");
              router.push("/build");
            }}
            className="rounded-full bg-btn px-5 py-2.5 text-sm font-medium text-btn-fg transition-[opacity,transform] hover:opacity-85 active:scale-[0.97]"
          >
            Make your Favorite Four
          </button>
        </div>
      </div>
    </Panel>
  );
}
