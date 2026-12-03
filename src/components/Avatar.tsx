/* eslint-disable @next/next/no-img-element -- profile photos come from Supabase Storage */

export function initials(name: string) {
  const parts = name.split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/**
 * Round profile picture. Without a photo: initials — dark for people with a
 * Paperboxd profile, muted for programme authors who haven't joined.
 */
export default function Avatar({
  name,
  src,
  active = true,
  className = "h-8 w-8 text-[11px]",
  decorative = false,
}: {
  name: string;
  src?: string | null;
  active?: boolean;
  className?: string;
  /** True when the name is printed right next to it (avoids reading it twice). */
  decorative?: boolean;
}) {
  if (src) {
    return (
      <img
        src={src}
        alt={decorative ? "" : `Profile photo of ${name}`}
        className={`shrink-0 rounded-full bg-line object-cover ${className}`}
        loading="lazy"
        decoding="async"
      />
    );
  }
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      className={`flex shrink-0 select-none items-center justify-center rounded-full font-medium ${
        active ? "bg-fg text-bg" : "bg-line/60 text-muted"
      } ${className}`}
    >
      {initials(name)}
    </span>
  );
}
