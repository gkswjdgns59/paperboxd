import type { Metadata } from "next";
import FourView from "@/components/FourView";
import { getPaper } from "@/lib/get-paper";
import { toSummary } from "@/lib/types";

export const metadata: Metadata = { title: "A Favorite Four · Paperboxd" };

// Login-free shared card: /f?p=id1,id2,id3,id4&n=Name&t=chi
export default async function SharedFour(props: PageProps<"/f">) {
  const sp = await props.searchParams;
  const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const ids = str(sp.p).split(",").slice(0, 4);
  const papers = await Promise.all(
    [0, 1, 2, 3].map(async (i) => {
      const p = ids[i] ? await getPaper(ids[i]) : null;
      return p ? toSummary(p) : null;
    }),
  );
  return <FourView theme={str(sp.t) === "all" ? "all" : "chi"} name={str(sp.n).slice(0, 40)} papers={papers} />;
}
