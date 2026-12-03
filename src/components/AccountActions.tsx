"use client";

import { useState } from "react";
import Panel from "./Panel";
import { BusyLabel } from "./Skeleton";
import { deleteProfile, signOut } from "@/lib/profile";

const row =
  "flex w-full items-center justify-between py-3.5 text-left text-[15px] transition-colors hover:text-fg";

/** Owner-only, at the foot of their profile: sign out, delete. */
export default function AccountActions() {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState("");

  return (
    <section aria-labelledby="account-h" className="mt-16">
      <h2 id="account-h" className="border-b border-line pb-3 text-sm font-medium">
        Account
      </h2>
      <ul className="divide-y divide-line border-b border-line">
        <li>
          <button
            type="button"
            disabled={signingOut}
            aria-busy={signingOut}
            onClick={async () => {
              setSigningOut(true);
              await signOut();
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload on purpose: no cached page may show stale profile data
              window.location.assign("/");
            }}
            className={row}
          >
            <BusyLabel busy={signingOut} idle="Sign out" working="Signing out…" />
          </button>
        </li>
        <li>
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className={`${row} text-red-600 hover:text-red-700 dark:text-red-400`}
          >
            Delete profile
          </button>
        </li>
      </ul>
      {error && (
        <p role="alert" className="mt-3 text-[13px] text-red-600 dark:text-red-400">
          {error}
        </p>
      )}


      <Panel open={confirmDelete} onClose={() => setConfirmDelete(false)} label="Delete profile" center>
        <div className="px-6 pb-6 pt-6">
          <h2 className="font-serif text-2xl leading-tight">Delete your profile?</h2>
          <p className="mt-2 text-[14px] leading-relaxed text-muted">
            This permanently removes your profile, photo and public Favorite Fours from Paperboxd. It can’t be undone.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-full px-4 py-2 text-sm text-muted transition-colors hover:bg-fg/[0.06] hover:text-fg"
            >
              Keep it
            </button>
            <button
              type="button"
              disabled={deleting}
              aria-busy={deleting}
              onClick={async () => {
                setDeleting(true);
                const r = await deleteProfile();
                if (!r.ok) {
                  setDeleting(false);
                  setConfirmDelete(false);
                  return setError(r.error ?? "Couldn’t delete your profile.");
                }
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload on purpose: no cached page may show stale profile data
                window.location.assign("/");
              }}
              className={`rounded-full bg-red-600 px-5 py-2 text-sm font-medium text-white transition-[opacity,transform] hover:opacity-90 active:scale-[0.97] ${
                deleting ? "cursor-progress" : ""
              }`}
            >
              <BusyLabel busy={deleting} idle="Delete" working="Deleting…" />
            </button>
          </div>
        </div>
      </Panel>
    </section>
  );
}
