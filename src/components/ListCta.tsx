"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ownsList } from "@/lib/mylist";

/** "Edit" for the list this browser owns, "Make your own" for everyone else. */
export default function ListCta({ listId, source }: { listId?: string; source?: string }) {
  const [own, setOwn] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage is only readable after mount
    if (listId) setOwn(ownsList(listId));
  }, [listId]);
  return (
    <Link
      href={own && source ? `/build?t=${source}` : "/build"}
      className="whitespace-nowrap rounded-full bg-btn px-5 py-2.5 text-sm font-medium text-btn-fg transition-[opacity,transform] hover:opacity-85 active:scale-[0.97]"
    >
      {own ? "Edit your Favorite Four" : "Make your own"}
    </Link>
  );
}
