import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FourView from "@/components/FourView";
import { getList } from "@/lib/lists";
import { profileIdOfList } from "@/lib/profiles";
import { firstName } from "@/lib/types";

export async function generateMetadata(props: PageProps<"/l/[id]">): Promise<Metadata> {
  const list = await getList((await props.params).id);
  return { title: list ? `${firstName(list.name)}’s Favorite Four · Paperboxd` : "List not found · Paperboxd" };
}

export default async function PublicList(props: PageProps<"/l/[id]">) {
  const list = await getList((await props.params).id);
  if (!list) notFound();
  const profileId = await profileIdOfList(list.id);
  return <FourView listId={list.id} profileId={profileId} theme={list.source} name={list.name} papers={list.papers} />;
}
