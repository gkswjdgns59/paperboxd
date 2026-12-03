import type { Metadata } from "next";
import { notFound } from "next/navigation";
import EditProfile from "./EditProfile";
import { getProfile } from "@/lib/profiles";

export const metadata: Metadata = { title: "Edit profile · Paperboxd" };

export default async function EditProfilePage(props: PageProps<"/u/[id]/edit">) {
  const profile = await getProfile((await props.params).id);
  if (!profile) notFound();
  return <EditProfile initial={profile} />;
}
