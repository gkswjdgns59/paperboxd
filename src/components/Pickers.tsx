import Link from "next/link";
import Avatar from "./Avatar";
import type { Picker } from "@/lib/profiles";

export const pickerHref = (p: Picker) => (p.profile ? `/u/${p.profile.id}` : `/l/${p.listId}`);

/** One person who put a paper in their Favorite Four. */
export function PickerChip({ p }: { p: Picker }) {
  const name = p.profile?.name ?? p.name;
  const aff = p.profile ? p.profile.affiliation : p.affiliation;
  return (
    <Link href={pickerHref(p)} className="group block text-center">
      <Avatar
        name={name}
        src={p.profile?.avatarUrl}
        decorative
        className="mx-auto h-14 w-14 text-sm transition-transform duration-200 group-hover:-translate-y-0.5 sm:h-16 sm:w-16"
      />
      <p className="mt-2 line-clamp-2 text-[13px] font-medium leading-tight underline decoration-transparent underline-offset-2 transition-colors group-hover:decoration-current">
        {name}
      </p>
      {aff && <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted">{aff}</p>}
    </Link>
  );
}
