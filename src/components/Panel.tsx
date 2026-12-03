"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** While any panel is open the page behind it must not scroll (iOS scrolls it otherwise). */
let locks = 0;
function lockScroll() {
  if (locks++ === 0) document.documentElement.dataset.locked = "";
}
function unlockScroll() {
  if (--locks <= 0) {
    locks = 0;
    delete document.documentElement.dataset.locked;
  }
}

/**
 * Bottom panel. Phones: a sheet attached to the bottom edge with a light scrim
 * (or the full screen, with `full`). Larger screens: a floating card near the
 * bottom, or a centred modal with `center`.
 */
export default function Panel({
  open,
  onClose,
  label,
  children,
  initialFocus,
  center = false,
  top = false,
  full = false,
}: {
  /** Phones: dock to the top edge (for typing, so the keyboard never covers it). */
  top?: boolean;
  /** Phones: take the whole screen (forms with suggestions; one scroll area, no fighting the page). */
  full?: boolean;
  /** Desktop: a centred modal with a dimmed page instead of a floating bottom card. */
  center?: boolean;
  open: boolean;
  onClose: () => void;
  label: string;
  children: ReactNode;
  initialFocus?: React.RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      lockScroll();
      if (initialFocus) requestAnimationFrame(() => initialFocus.current?.focus({ preventScroll: true }));
    } else if (!open && d.open) {
      d.close();
    }
  }, [open, initialFocus]);

  // Release the scroll lock however the dialog closes (Esc, backdrop, unmount).
  useEffect(() => {
    if (!open) return;
    return () => unlockScroll();
  }, [open]);

  const phone = full
    ? "mt-0 h-[100dvh] max-h-none rounded-none"
    : top
      ? "mb-auto max-h-[85dvh] rounded-b-2xl sm:mt-auto"
      : "mt-auto max-h-[85dvh] rounded-t-2xl";

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-label={label}
      className={`panel m-0 w-full max-w-none overscroll-contain bg-raised ${full ? "overflow-y-auto" : "overflow-hidden"} ${phone} p-0 text-fg shadow-[0_-8px_40px_rgba(0,0,0,.12)] backdrop:bg-black/20 sm:mx-auto sm:h-fit sm:max-h-[85dvh] sm:rounded-2xl sm:shadow-[0_12px_48px_rgba(0,0,0,.16)] ${
        center || full ? "sm:my-auto sm:max-w-sm sm:backdrop:bg-black/30" : "sm:mb-8 sm:max-w-md sm:backdrop:bg-transparent"
      } ${full ? "sm:max-w-md" : ""}`}
    >
      {!top && !full && <div className="mx-auto mt-2 h-1 w-9 rounded-full bg-line sm:hidden" aria-hidden />}
      {children}
    </dialog>
  );
}
