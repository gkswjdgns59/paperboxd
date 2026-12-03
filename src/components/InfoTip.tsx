"use client";

import { useId, useState } from "react";
import { IconQuestion } from "./icons";

/** A small "?" that explains something in one sentence — on hover, keyboard focus or tap. */
export default function InfoTip({ label, text }: { label: string; text: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span className="group relative inline-flex align-middle">
      <button
        type="button"
        aria-label={label}
        aria-describedby={id}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === "Escape" && setOpen(false)}
        className="flex h-6 w-6 items-center justify-center rounded-full text-faint transition-colors hover:bg-fg/[0.06] hover:text-fg"
      >
        <IconQuestion width={15} height={15} />
      </button>
      <span
        role="tooltip"
        id={id}
        className={`pointer-events-none absolute left-[-0.5rem] top-full z-20 mt-1.5 w-[min(16rem,calc(100vw-2.5rem))] rounded-lg bg-fg px-3 py-2 text-[12px] font-normal leading-snug text-bg shadow-lg transition-[opacity,transform] duration-150 ${
          open
            ? "translate-y-0 opacity-100"
            : "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-has-[:focus-visible]:translate-y-0 group-has-[:focus-visible]:opacity-100"
        }`}
      >
        {text}
      </span>
    </span>
  );
}
