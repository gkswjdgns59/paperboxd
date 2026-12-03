"use client";

import { forwardRef } from "react";
import { Skyline, Sparkles } from "./CardStage";
import { LogoMark, Wordmark } from "./Logo";
import TextPoster from "./TextPoster";
import { SOURCE_LABEL, type PaperSummary, type Source } from "@/lib/types";

/**
 * The image people save and post: a 9:16 story card (540×960 CSS px, exported
 * at 2× = 1080×1920). Rendered off-screen only while exporting.
 */
const ShareCard = forwardRef<
  HTMLDivElement,
  {
    theme: Source;
    title: string;
    /** Each paper with its film poster already inlined as a data URL (or null for the text poster). */
    items: { paper: PaperSummary; src: string | null }[];
    link: string;
  }
>(function ShareCard({ theme, title, items, link }, ref) {
  const chi = theme === "chi";
  const colors = chi
    ? { bg: "#2a3d6d", fg: "#fbf6ea", muted: "#bcc6e0", accent: "#f4b638" }
    : { bg: "#f8f8f7", fg: "#1b1b19", muted: "#6b6b6a", accent: "#1b1b19" };

  return (
    <div
      ref={ref}
      style={{ width: 540, height: 960, background: colors.bg, color: colors.fg }}
      className="relative flex flex-col overflow-hidden px-12 pt-10"
    >
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <LogoMark className="h-[22px] w-auto" />
          <Wordmark className="h-[14px] w-auto" />
        </span>
        <span className="flex items-center gap-1.5 text-[13px]" style={{ color: colors.accent }}>
          {SOURCE_LABEL[theme]}
          {chi && <Sparkles className="h-4 w-auto" />}
        </span>
      </div>
      <h2 className="mt-9 font-serif text-[36px] leading-[1.04] tracking-[-0.02em]">{title}</h2>

      <div className="mt-6 grid grid-cols-2 gap-3.5">
        {items.map(({ paper: p, src }) => (
          <div key={p.id} className="relative overflow-hidden rounded-[4px] shadow-[0_12px_28px_-14px_rgba(0,0,0,0.5)]">
            <TextPoster id={p.id} title={p.title} authors={p.authors} venue={p.venue} year={p.year} />
            {src && (
              // eslint-disable-next-line @next/next/no-img-element -- inlined data URL for export
              <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
            )}
          </div>
        ))}
      </div>

      <p className="mt-4 text-center text-[12px] tracking-[0.01em]" style={{ color: colors.muted }}>
        {link}
      </p>
      {chi && <Skyline className="absolute inset-x-0 bottom-0 h-[84px] w-full" />}
    </div>
  );
});

export default ShareCard;
