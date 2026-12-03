"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/explore", label: "Explore" },
  { href: "/popular", label: "Popular" },
  { href: "/build", label: "My Favorite Four" },
];

/** Header links, all in one colour; the current section is marked for screen readers (aria-current). */
export default function NavLinks() {
  const path = usePathname();
  return (
    <div className="mr-0.5 flex items-center gap-1.5 text-[12.5px] text-muted min-[380px]:gap-2.5 min-[380px]:text-[13px] sm:mr-2 sm:gap-4 sm:text-sm">
      {LINKS.map((l) => {
        const here = path === l.href || path.startsWith(`${l.href}/`);
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={here ? "page" : undefined}
            className="whitespace-nowrap transition-colors hover:text-fg"
          >
            {l.label}
          </Link>
        );
      })}
    </div>
  );
}
