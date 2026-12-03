"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ProfileBone, SkeletonPage } from "@/components/Skeleton";
import { requestSignIn, syncProfile, useProfile } from "@/lib/profile";

/** "/me" → your profile page (gives an older, device-only profile its server id first). */
export default function Me() {
  const profile = useProfile();
  const router = useRouter();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!profile) return;
    if (profile.id) return router.replace(`/u/${profile.id}`);
    void syncProfile().then((r) => {
      if (r?.ok && r.profile.id) router.replace(`/u/${r.profile.id}`);
      else setFailed(true);
    });
  }, [profile, router]);

  if (profile && !failed) {
    return (
      <SkeletonPage label="Opening your profile">
        <ProfileBone />
      </SkeletonPage>
    );
  }

  return (
    <div className="mx-auto w-full max-w-xl px-5 pt-16 text-center">
      {!profile ? (
        <>
          <p className="text-[15px] text-muted">Sign in to see your profile.</p>
          <button
            type="button"
            onClick={requestSignIn}
            className="mt-5 rounded-full bg-btn px-5 py-2.5 text-sm font-medium text-btn-fg transition-[opacity,transform] hover:opacity-85 active:scale-[0.97]"
          >
            Sign in
          </button>
        </>
      ) : (
        <>
          <p className="text-[15px] text-muted">Your profile couldn’t be loaded right now. Please try again in a moment.</p>
          <Link href="/build" className="mt-5 inline-block text-sm underline decoration-line underline-offset-4 hover:decoration-fg">
            Go to My Favorite Four
          </Link>
        </>
      )}
    </div>
  );
}
