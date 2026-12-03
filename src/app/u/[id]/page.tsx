import type { Metadata } from "next";
import { notFound } from "next/navigation";
import AccountActions from "@/components/AccountActions";
import Avatar from "@/components/Avatar";
import BackLink from "@/components/BackLink";
import Participation, { participationOf } from "@/components/Participation";
import { EditProfileButton, OwnerOnly, ProfileFour } from "@/components/ProfileParts";
import SiteFooter from "@/components/SiteFooter";
import { IconArrowUpRight, IconLinkedIn } from "@/components/icons";
import { readPosters } from "@/lib/posters";
import { getProfile, listsOfProfile } from "@/lib/profiles";
import { firstName } from "@/lib/types";

export async function generateMetadata(props: PageProps<"/u/[id]">): Promise<Metadata> {
  const p = await getProfile((await props.params).id);
  return { title: p ? `${p.name} · Paperboxd` : "Profile not found · Paperboxd" };
}

export default async function ProfilePage(props: PageProps<"/u/[id]">) {
  const { id } = await props.params;
  const profile = await getProfile(id);
  if (!profile) notFound();

  const pid = profile.author_pid;
  const lists = await listsOfProfile(profile.id);
  const posters = await readPosters([
    ...(pid ? participationOf(pid).papers.map((p) => p.id) : []),
    ...(lists.chi?.papers ?? []).map((p) => p.id),
    ...(lists.all?.papers ?? []).map((p) => p.id),
  ]);

  return (
    <>
      <div className="mx-auto w-full max-w-3xl px-5 pt-5 sm:pt-8">
        <BackLink href="/explore" label="Explore" />

        <header className="mt-6 flex items-center gap-5 sm:mt-8 sm:gap-7">
          <Avatar name={profile.name} src={profile.avatarUrl} className="h-20 w-20 text-2xl sm:h-28 sm:w-28 sm:text-3xl" />
          <div className="min-w-0">
            <h1 className="font-serif text-[30px] leading-[1.05] tracking-[-0.015em] sm:text-[44px]">{profile.name}</h1>
            {profile.affiliation && <p className="mt-1.5 text-[15px] text-muted">{profile.affiliation}</p>}
            <div className="mt-3.5 flex flex-wrap items-center gap-2">
              {profile.linkedin && (
                <a
                  href={profile.linkedin}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-[13px] font-medium transition-[background-color,border-color,transform] hover:border-fg/40 hover:bg-fg/[0.04] active:scale-[0.97]"
                >
                  <IconLinkedIn width={14} height={14} />
                  LinkedIn
                  <span className="sr-only">(opens in a new tab)</span>
                  <IconArrowUpRight width={14} height={14} className="text-muted" />
                </a>
              )}
              <EditProfileButton id={profile.id} />
            </div>
          </div>
        </header>

        <ProfileFour profileId={profile.id} firstName={firstName(profile.name)} lists={lists} posters={posters} />

        {pid && <Participation pid={pid} posters={posters} />}

        <OwnerOnly id={profile.id}>
          <AccountActions />
        </OwnerOnly>
      </div>
      <SiteFooter />
    </>
  );
}
