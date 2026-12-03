import type { SVGProps } from "react";

// 20×20 line icons, 1.5px stroke, inherit currentColor.
function Svg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    />
  );
}

export const IconPlus = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M10 4v12M4 10h12" />
  </Svg>
);
export const IconSearch = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="9" cy="9" r="5.5" />
    <path d="m13.2 13.2 3.3 3.3" />
  </Svg>
);
export const IconClose = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="m5 5 10 10M15 5 5 15" />
  </Svg>
);
export const IconShare = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M10 12.5V3M6.5 6.5 10 3l3.5 3.5" />
    <path d="M6 9.5H5a1 1 0 0 0-1 1V16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-5.5a1 1 0 0 0-1-1h-1" />
  </Svg>
);
export const IconLink = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M8.5 11.5a3 3 0 0 0 4.2 0l2.6-2.6a3 3 0 0 0-4.2-4.2l-.8.8" />
    <path d="M11.5 8.5a3 3 0 0 0-4.2 0l-2.6 2.6a3 3 0 0 0 4.2 4.2l.8-.8" />
  </Svg>
);
export const IconQr = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <rect x="3.5" y="3.5" width="5" height="5" rx=".5" />
    <rect x="11.5" y="3.5" width="5" height="5" rx=".5" />
    <rect x="3.5" y="11.5" width="5" height="5" rx=".5" />
    <path d="M11.5 11.5h2v2M16.5 11.5v0M11.5 16.5h5v-2.5" />
  </Svg>
);
export const IconDownload = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M10 3v9.5M6.5 9 10 12.5 13.5 9M4 16.5h12" />
  </Svg>
);
export const IconCheck = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="m4.5 10.5 3.5 3.5 7.5-8" />
  </Svg>
);
export const IconArrowUpRight = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M6.5 13.5 13.5 6.5M7.5 6.5h6v6" />
  </Svg>
);
export const IconSwap = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M4 7.5h11l-3-3M16 12.5H5l3 3" />
  </Svg>
);
export const IconTrash = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M4.5 6h11M8 6V4.5h4V6M6 6l.7 9.6a1 1 0 0 0 1 .9h4.6a1 1 0 0 0 1-.9L14 6" />
  </Svg>
);
export const IconChevronDown = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="m6 8 4 4 4-4" />
  </Svg>
);
export const IconUser = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="10" cy="7" r="3" />
    <path d="M4.5 16.5a5.5 5.5 0 0 1 11 0" />
  </Svg>
);
export const IconSun = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="10" cy="10" r="3.2" />
    <path d="M10 2.5v1.5M10 16v1.5M2.5 10H4M16 10h1.5M4.7 4.7l1 1M14.3 14.3l1 1M4.7 15.3l1-1M14.3 5.7l1-1" />
  </Svg>
);
export const IconMoon = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M16 11.6A6.5 6.5 0 0 1 8.4 4a6.5 6.5 0 1 0 7.6 7.6Z" />
  </Svg>
);
export const IconGlobe = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="10" cy="10" r="6.5" />
    <path d="M3.5 10h13M10 3.5c1.8 1.9 2.7 4 2.7 6.5s-.9 4.6-2.7 6.5c-1.8-1.9-2.7-4-2.7-6.5s.9-4.6 2.7-6.5Z" />
  </Svg>
);
export const IconLock = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <rect x="4.5" y="9" width="11" height="7.5" rx="1.5" />
    <path d="M7 9V6.8a3 3 0 0 1 6 0V9" />
  </Svg>
);
export const IconArrowLeft = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M16 10H4.5M9 5.5 4.5 10 9 14.5" />
  </Svg>
);
export const IconArrowUp = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M10 16V4.5M5.5 9 10 4.5 14.5 9" />
  </Svg>
);
export const IconZoomIn = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="9" cy="9" r="5.5" />
    <path d="m13.2 13.2 3.3 3.3M9 6.5v5M6.5 9h5" />
  </Svg>
);
export const IconAlert = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M8.7 3.8a1.5 1.5 0 0 1 2.6 0l5.8 10.1a1.5 1.5 0 0 1-1.3 2.2H4.2a1.5 1.5 0 0 1-1.3-2.2Z" />
    <path d="M10 8v3.2M10 13.6v.1" />
  </Svg>
);
export const IconCamera = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M3.5 7.5a1.5 1.5 0 0 1 1.5-1.5h1.8L8 4.5h4L13.2 6H15a1.5 1.5 0 0 1 1.5 1.5v7A1.5 1.5 0 0 1 15 16H5a1.5 1.5 0 0 1-1.5-1.5Z" />
    <circle cx="10" cy="10.8" r="2.7" />
  </Svg>
);
export const IconPencil = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M12.5 4.5 15.5 7.5 7.5 15.5H4.5V12.5Z" />
  </Svg>
);
export const IconQuestion = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="10" cy="10" r="6.5" />
    <path d="M8.2 8.2a1.9 1.9 0 1 1 2.6 1.8c-.5.2-.8.6-.8 1.1v.4M10 13.6v.1" />
  </Svg>
);
/** LinkedIn's "in" mark, filled (brand glyph, simplified). */
export const IconLinkedIn = (p: SVGProps<SVGSVGElement>) => (
  <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden fill="currentColor" {...p}>
    <path d="M4.5 2.75a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5ZM3 7.5h3V17H3Zm5 0h2.9v1.3h.04c.4-.76 1.38-1.56 2.84-1.56 3.04 0 3.6 2 3.6 4.6V17h-3v-4.6c0-1.1-.02-2.5-1.52-2.5-1.52 0-1.76 1.19-1.76 2.42V17H8Z" />
  </svg>
);
export const IconCalendar = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <rect x="3.5" y="4.5" width="13" height="12" rx="1.5" />
    <path d="M3.5 8.5h13M7 3v3M13 3v3" />
  </Svg>
);
export const IconClock = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <circle cx="10" cy="10" r="6.5" />
    <path d="M10 6.5V10l2.5 1.5" />
  </Svg>
);
export const IconPin = (p: SVGProps<SVGSVGElement>) => (
  <Svg {...p}>
    <path d="M10 17s-5-4.6-5-8.5a5 5 0 0 1 10 0C15 12.4 10 17 10 17Z" />
    <circle cx="10" cy="8.5" r="1.8" />
  </Svg>
);
