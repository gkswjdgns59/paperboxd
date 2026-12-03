"use client";

import { useLayoutEffect, type ReactNode, type Ref } from "react";
import type { Source } from "@/lib/types";

/** Tints the whole page while a card page is mounted. */
function useCardTheme(theme: Source) {
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.card = theme;
    return () => {
      delete root.dataset.card;
    };
  }, [theme]);
}


/**
 * A full-screen Favorite Four page — the page *is* the card. Fits one viewport on
 * phones and desktops: title row, four posters, an action row.
 */
export default function CardStage({
  theme,
  title,
  right,
  bottom,
  children,
  captureRef,
  top,
}: {
  /** Pinned to the top-left corner (e.g. a back link). */
  top?: ReactNode;
  theme: Source;
  title: string;
  right?: ReactNode;
  bottom?: ReactNode;
  children: ReactNode;
  captureRef?: Ref<HTMLDivElement>;
}) {
  useCardTheme(theme);
  const chi = theme === "chi";

  return (
    // dvh = the screen actually visible (without the browser's toolbars), so
    // the whole card always fits and the page never needs to scroll.
    <div className="card-stage relative flex flex-col overflow-hidden">
      <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center px-4 sm:px-5">
        <div className="card-area flex min-h-0 w-full flex-1 items-center justify-center py-2 sm:py-4">
          <div ref={captureRef} className="card-body bg-bg">
            {/* Fixed-height rows; the posters get the rest (see .card-body in globals.css). */}
            <div className="flex h-8 min-w-0 items-center">{top}</div>
            {/* The collection label/switch sits on the title's line, centred on it. */}
            <div className="mb-2 flex h-9 items-center justify-between gap-3 sm:mb-4 sm:h-12">
              <h1 className="card-title flex min-w-0 items-center gap-1 font-serif leading-none tracking-[-0.02em] sm:gap-2 sm:text-4xl">
                <span className="truncate pb-0.5">{title}</span>
                {chi && <Sparkles className="-mt-2 h-4 w-auto shrink-0 sm:-mt-3 sm:h-8" />}
              </h1>
              {right && <div className="shrink-0">{right}</div>}
            </div>
            {children}
          </div>
        </div>
        {/* Same height for both themes, so switching never moves the posters. */}
        <div className="card-foot flex w-full shrink-0 flex-col items-center gap-0.5 sm:gap-1">
          {bottom}
          <a
            href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
            target="_blank"
            rel="noreferrer"
            className="text-[10px] text-faint transition-colors hover:text-muted"
          >
            Programme data © ACM CHI, licensed under CC BY-NC-SA 4.0.
          </a>
        </div>
      </div>
      <Skyline
        className={`card-skyline pointer-events-none absolute inset-x-0 bottom-0 w-full transition-opacity duration-500 ${
          chi ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}

const C = { yellow: "#f4b638", orange: "#ec8a2a", pink: "#e98bbd", blue: "#3563c9", coral: "#f2706b" };

/** Three four-point sparkles, CHI '27 style. */
export function Sparkles({ className = "" }: { className?: string }) {
  const star = (x: number, y: number, r: number, fill: string) => (
    <path
      transform={`translate(${x} ${y}) scale(${r / 10})`}
      d="M0-10C1-2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z"
      fill={fill}
    />
  );
  return (
    <svg viewBox="0 0 48 40" className={className} aria-hidden>
      {star(14, 12, 10, C.blue)}
      {star(36, 16, 9, C.yellow)}
      {star(20, 31, 8, C.coral)}
    </svg>
  );
}

type Roof = "flat" | "spire" | "steps" | "dome" | "twin";
type Tower = { x: number; w: number; h: number; fill: string; dots: boolean; roof: Roof };

// A hand-placed skyline: buildings overlap slightly so there are no gaps,
// and every base sinks below the ground line.
const TOWERS: Tower[] = (() => {
  const plan: [number, number, string, boolean, Roof][] = [
    [34, 38, C.orange, true, "flat"],
    [30, 56, C.pink, true, "twin"],
    [40, 46, C.yellow, false, "steps"],
    [26, 70, C.blue, false, "spire"],
    [44, 58, C.pink, true, "flat"],
    [30, 84, C.yellow, false, "steps"],
    [38, 66, C.orange, true, "dome"],
    [34, 100, C.blue, false, "flat"],
    [46, 76, C.pink, true, "twin"],
    [30, 90, C.orange, true, "spire"],
    [40, 62, C.yellow, false, "flat"],
    [32, 72, C.blue, false, "steps"],
    [42, 52, C.pink, true, "dome"],
    [30, 44, C.orange, true, "flat"],
    [36, 34, C.yellow, false, "flat"],
  ];
  const total = plan.reduce((a, [w]) => a + w - 2, 0);
  let x = 1200 - total / 2;
  return plan.map(([w, h, fill, dots, roof]) => {
    const t = { x, w, h, fill, dots, roof };
    x += w - 2;
    return t;
  });
})();

const GROUND = 112;

function roofPath({ x, w, h, roof }: Tower) {
  const top = GROUND - h;
  const r = x + w;
  switch (roof) {
    case "spire":
      return `M${x} ${top}L${x + w / 2} ${top - 18}L${r} ${top}Z`;
    case "steps":
      return `M${x + w * 0.15} ${top}V${top - 7}H${x + w * 0.3}V${top - 13}H${r - w * 0.3}V${top - 7}H${r - w * 0.15}V${top}Z`;
    case "dome":
      return `M${x + 4} ${top}A${w / 2 - 4} ${w / 2 - 4} 0 0 1 ${r - 4} ${top}Z`;
    case "twin":
      return `M${x + 3} ${top}L${x + 8} ${top - 14}L${x + 13} ${top}ZM${r - 13} ${top}L${r - 8} ${top - 14}L${r - 3} ${top}Z`;
    default:
      return "";
  }
}

/** Pittsburgh at the foot of the card: a dotted skyline between two yellow arch bridges. */
export function Skyline({ className = "" }: { className?: string }) {
  const bridge = (x0: number, x1: number, rise: number) => {
    const w = x1 - x0;
    const hangers = Array.from({ length: 11 }, (_, i) => {
      const t = (i + 1) / 12;
      const x = x0 + w * t;
      const y = GROUND - 4 * rise * t * (1 - t);
      return `M${x.toFixed(1)} ${(y + 3).toFixed(1)}V${GROUND}`;
    }).join("");
    return (
      <g stroke={C.yellow} fill="none" strokeLinecap="round">
        <path d={`M${x0} ${GROUND + 2}Q${x0 + w / 2} ${GROUND - 2 * rise} ${x1} ${GROUND + 2}`} strokeWidth="11" />
        <path d={hangers} strokeWidth="4" />
      </g>
    );
  };
  const star = (x: number, y: number, r: number, fill: string) => (
    <path
      transform={`translate(${x} ${y}) scale(${r / 10})`}
      d="M0-10C1-2 2-1 10 0 2 1 1 2 0 10-1 2-2 1-10 0-2-1-1-2 0-10Z"
      fill={fill}
    />
  );

  return (
    <svg viewBox="0 0 2400 140" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden>
      <defs>
        <pattern id="pbx-dots" width="8" height="8" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.25" fill="#fff" opacity=".7" />
        </pattern>
      </defs>

      {star(1010, 30, 7, C.blue)}
      {star(1395, 20, 6, C.yellow)}
      {star(1450, 44, 4.5, C.coral)}

      {TOWERS.map((t) => (
        <g key={t.x}>
          <path d={roofPath(t)} fill={t.fill} />
          <rect x={t.x} y={GROUND - t.h} width={t.w} height={t.h + 10} fill={t.fill} />
          {t.dots ? (
            <rect x={t.x + 3} y={GROUND - t.h + 4} width={t.w - 6} height={t.h} fill="url(#pbx-dots)" />
          ) : (
            <path
              d={`M${t.x + t.w * 0.35} ${GROUND - t.h + 8}V${GROUND}M${t.x + t.w * 0.68} ${GROUND - t.h + 8}V${GROUND}`}
              stroke="#fff"
              strokeOpacity=".45"
              strokeWidth="1.5"
            />
          )}
        </g>
      ))}

      {bridge(560, 900, 46)}
      {bridge(1500, 1840, 46)}

      <path
        d={`M0 140V${GROUND + 2}C300 ${GROUND - 2} 600 ${GROUND + 4} 900 ${GROUND}S1500 ${GROUND - 3} 1800 ${GROUND + 1}S2200 ${GROUND + 3} 2400 ${GROUND}V140Z`}
        fill={C.yellow}
      />
      <path d="M0 140V128C400 122 800 132 1200 127S2000 122 2400 128V140Z" fill={C.orange} />
    </svg>
  );
}
