import type { CSSProperties, ReactNode } from "react";
import { hash, rng } from "@/lib/seed";
import { CHI_YEAR } from "@/lib/types";

// Swiss / International Typographic Style posters generated from a paper's
// title. Pure function of the paper id, so everyone sees the same poster.

// Accents reach 3:1 against the background (WCAG AA for large text).
const PALETTES = [
  { bg: "#f2eee3", fg: "#111111", ac: "#e3001b" },
  { bg: "#e3001b", fg: "#ffffff", ac: "#111111" },
  { bg: "#111111", fg: "#f2eee3", ac: "#ffb81c" },
  { bg: "#1240ab", fg: "#ffffff", ac: "#ff6a47" },
  { bg: "#f5f4ef", fg: "#111111", ac: "#1240ab" },
  { bg: "#ffb81c", fg: "#111111", ac: "#cc0019" },
  { bg: "#0d6b4f", fg: "#f2eee3", ac: "#ffd23f" },
  { bg: "#ece6f6", fg: "#24124d", ac: "#e0226a" },
] as const;

const LAYOUTS = ["stack", "vertical", "circle", "initial", "bars", "grid"] as const;

const STOP = new Set(
  "a an the of for and or in on to with from by at via as is are we our how what when why do does into towards toward through using its their".split(
    " ",
  ),
);

type Props = {
  id: string;
  title: string;
  authors?: string[];
  venue?: string;
  year?: number | null;
  className?: string;
};

function splitTitle(title: string) {
  const i = title.search(/[:?–—]/);
  if (i > 8 && i < title.length - 4) {
    const head = title.slice(0, i + (title[i] === "?" ? 1 : 0)).trim();
    const sub = title.slice(i + 1).trim();
    return { head, sub };
  }
  return { head: title, sub: "" };
}

/** Pick a font size (in cqw) so the longest word and total length fit. */
function fit(text: string, max: number, stretch: number, lines = 6) {
  const words = text.split(/\s+/);
  const longest = Math.max(...words.map((w) => w.length), 1);
  const charW = 0.58 * (stretch / 100); // approx glyph width per em
  const byWord = 86 / (longest * charW);
  const byArea = Math.sqrt((86 * lines * 0.92 * 86) / (text.length * charW * 1.0)) * 0.62;
  return Math.max(4.2, Math.min(max, byWord, byArea));
}

function keyword(title: string) {
  const words = title
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP.has(w.toLowerCase()));
  return words.sort((a, b) => b.length - a.length)[0] ?? title.split(" ")[0];
}

export default function TextPoster({ id, title, authors = [], venue, year: rawYear, className = "" }: Props) {
  const year = id.startsWith("chi") ? CHI_YEAR : rawYear;
  const seed = hash(id);
  const r = rng(seed);
  const pal = PALETTES[seed % PALETTES.length];
  const layout = LAYOUTS[(seed >>> 8) % LAYOUTS.length];
  const { head, sub } = splitTitle(title);
  const lead = authors[0] ? (authors.length > 1 ? `${authors[0]} et al.` : authors[0]) : "";
  const num = String((seed % 97) + 1).padStart(2, "0");

  const base: CSSProperties = {
    background: pal.bg,
    color: pal.fg,
    containerType: "inline-size",
    fontFamily: "var(--font-archivo), system-ui, sans-serif",
  };

  const meta = (
    <div
      className="absolute inset-x-[6cqw] bottom-[5cqw] flex items-end justify-between gap-[3cqw] uppercase"
      style={{ fontSize: "3.6cqw", letterSpacing: "0.04em", lineHeight: 1.15, fontStretch: "100%" }}
    >
      <span className="line-clamp-2 font-semibold">{lead}</span>
      <span className="shrink-0 text-right opacity-80">
        {venue?.toLowerCase().includes("chi") || id.startsWith("chi") ? "CHI" : "Paper"}
        {year ? ` ’${String(year).slice(2)}` : ""}
      </span>
    </div>
  );

  let body: ReactNode;

  if (layout === "stack") {
    const stretch = 62;
    const size = fit(head.toUpperCase(), 22, stretch * 1.3, 7);
    const words = head.split(/\s+/);
    const hot = Math.floor(r() * words.length);
    body = (
      <>
        <div className="absolute left-[6cqw] top-[5cqw] font-mono" style={{ fontSize: "3.4cqw" }}>
          № {num}
        </div>
        <div className="absolute right-[6cqw] top-[6cqw] h-[1px] w-[40cqw]" style={{ background: pal.fg }} />
        <div
          className="absolute inset-x-[6cqw] top-[14cqw] font-black uppercase"
          style={{ fontSize: `${size}cqw`, lineHeight: 0.86, fontStretch: `${stretch}%`, letterSpacing: "-0.01em" }}
        >
          {words.map((w, i) => (
            <span key={i} style={i === hot ? { color: pal.ac } : undefined}>
              {w}{" "}
            </span>
          ))}
        </div>
      </>
    );
  } else if (layout === "vertical") {
    const stretch = 75;
    const size = Math.min(fit(head, 30, stretch, 2) * 1.35, 24);
    body = (
      <>
        <div
          className="absolute right-[7cqw] top-[7cqw] aspect-square w-[26cqw] rounded-full"
          style={{ background: pal.ac }}
        />
        <div
          className="absolute bottom-[16cqw] left-[4cqw] top-[5cqw] font-extrabold"
          style={{
            writingMode: "vertical-rl",
            transform: "rotate(180deg)",
            fontSize: `${size}cqw`,
            lineHeight: 0.9,
            fontStretch: `${stretch}%`,
            letterSpacing: "-0.02em",
          }}
        >
          {head}
        </div>
        {sub && (
          <p
            className="absolute right-[7cqw] top-[40cqw] w-[44cqw] font-medium"
            style={{ fontSize: "4.2cqw", lineHeight: 1.2 }}
          >
            {sub}
          </p>
        )}
      </>
    );
  } else if (layout === "circle") {
    const stretch = 100;
    const size = fit(head, 11, stretch, 5);
    const cx = 30 + r() * 40;
    body = (
      <>
        <div
          className="absolute aspect-square w-[78cqw] rounded-full"
          style={{ background: pal.ac, left: `${cx - 39}cqw`, top: "-8cqw" }}
        />
        <div
          className="absolute aspect-square w-[30cqw] rounded-full border-[0.8cqw]"
          style={{ borderColor: pal.fg, left: `${cx + 12}cqw`, top: "48cqw" }}
        />
        <div
          className="absolute inset-x-[6cqw] top-[78cqw] font-bold"
          style={{ fontSize: `${size}cqw`, lineHeight: 0.98, fontStretch: `${stretch}%`, letterSpacing: "-0.02em" }}
        >
          {head}
        </div>
      </>
    );
  } else if (layout === "initial") {
    const letter = head.replace(/[^\p{L}\p{N}]/gu, "").charAt(0).toUpperCase() || "P";
    const stretch = 90;
    const size = fit(head, 10, stretch, 5);
    body = (
      <>
        <div
          className="absolute -right-[18cqw] -top-[34cqw] select-none font-black"
          aria-hidden
          style={{ fontSize: "150cqw", lineHeight: 1, color: pal.ac, fontStretch: "125%" }}
        >
          {letter}
        </div>
        <div className="absolute left-[6cqw] top-[6cqw] font-mono" style={{ fontSize: "3.4cqw" }}>
          {num} / 04
        </div>
        <div
          className="absolute inset-x-[6cqw] bottom-[18cqw] font-bold"
          style={{ fontSize: `${size}cqw`, lineHeight: 1, fontStretch: `${stretch}%`, letterSpacing: "-0.015em" }}
        >
          {head}
        </div>
      </>
    );
  } else if (layout === "bars") {
    const word = keyword(head).toUpperCase();
    const angle = -8 - Math.floor(r() * 14);
    const stretch = 70;
    const size = fit(head, 9.5, 100, 5);
    body = (
      <>
        <div
          className="absolute -left-[20cqw] top-[12cqw] w-[140cqw] space-y-[3cqw]"
          style={{ transform: `rotate(${angle}deg)` }}
          aria-hidden
        >
          {[pal.ac, pal.fg, pal.ac].map((c, i) => (
            <div
              key={i}
              className="overflow-hidden whitespace-nowrap font-black uppercase"
              style={{
                background: c,
                color: c === pal.fg ? pal.bg : pal.bg,
                fontSize: "11cqw",
                lineHeight: 1.05,
                fontStretch: `${stretch}%`,
                paddingLeft: `${8 + i * 14}cqw`,
              }}
            >
              {`${word} ${word} ${word}`}
            </div>
          ))}
        </div>
        <div
          className="absolute inset-x-[6cqw] bottom-[18cqw] font-semibold"
          style={{ fontSize: `${size}cqw`, lineHeight: 1.02, letterSpacing: "-0.01em" }}
        >
          {head}
        </div>
      </>
    );
  } else {
    // grid
    const cells = Array.from({ length: 24 }, () => r());
    const stretch = 85;
    const size = fit(head, 10, stretch, 4);
    body = (
      <>
        <div
          className="absolute inset-x-[6cqw] top-[6cqw] font-extrabold"
          style={{ fontSize: `${size}cqw`, lineHeight: 0.98, fontStretch: `${stretch}%`, letterSpacing: "-0.02em" }}
        >
          {head}
        </div>
        <div
          className="absolute inset-x-[6cqw] bottom-[17cqw] grid grid-cols-6 gap-[1.6cqw]"
          aria-hidden
        >
          {cells.map((v, i) => (
            <div
              key={i}
              className="aspect-square"
              style={{
                background: v > 0.82 ? pal.ac : v > 0.5 ? pal.fg : "transparent",
                border: v <= 0.5 ? `0.5cqw solid ${pal.fg}` : undefined,
                borderRadius: v > 0.66 && v <= 0.82 ? "50%" : 0,
                opacity: v > 0.5 && v <= 0.82 ? 0.9 : 1,
              }}
            />
          ))}
        </div>
      </>
    );
  }

  return (
    <div
      className={`relative aspect-[2/3] w-full overflow-hidden ${className}`}
      style={base}
      role="img"
      aria-label={`Typographic poster for “${title}”`}
    >
      {body}
      {meta}
    </div>
  );
}
