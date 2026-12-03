"use client";

/* eslint-disable @next/next/no-img-element -- local preview of a not-yet-saved photo */

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Avatar from "@/components/Avatar";
import AvatarCropper, { loadPhoto, type Loaded } from "@/components/AvatarCropper";
import BackLink from "@/components/BackLink";
import NameFields, { FORM_INPUT, type NameValue } from "@/components/NameFields";
import { IconCamera } from "@/components/icons";
import { BusyLabel } from "@/components/Skeleton";
import { removeAvatar, saveProfile, uploadAvatar, useProfile } from "@/lib/profile";
import type { PublicProfile } from "@/lib/profiles";
import { normaliseLinkedIn } from "@/lib/types";

/** A photo change waiting for "Save": a new cropped photo, or removal. */
type PhotoChange = { kind: "new"; blob: Blob; preview: string } | { kind: "remove" } | null;

export default function EditProfile({ initial }: { initial: PublicProfile }) {
  const me = useProfile();
  const [mounted, setMounted] = useState(false);
  const [names, setNames] = useState<NameValue>({
    name: initial.name,
    affiliation: initial.affiliation ?? "",
    authorPid: initial.author_pid,
  });
  const [linkedin, setLinkedin] = useState(initial.linkedin ?? "");
  const [linkedinError, setLinkedinError] = useState("");
  const [photo, setPhoto] = useState<PhotoChange>(null);
  const [cropping, setCropping] = useState<Loaded | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- ownership is known only in the browser
  useEffect(() => setMounted(true), []);
  useEffect(() => () => void (cropping && URL.revokeObjectURL(cropping.url)), [cropping]);
  useEffect(() => () => void (photo?.kind === "new" && URL.revokeObjectURL(photo.preview)), [photo]);

  const shown = photo?.kind === "new" ? photo.preview : photo?.kind === "remove" ? null : initial.avatarUrl;
  const fieldsDirty =
    names.name.trim() !== initial.name ||
    names.affiliation.trim() !== (initial.affiliation ?? "") ||
    names.authorPid !== initial.author_pid ||
    (normaliseLinkedIn(linkedin) || "") !== (initial.linkedin ?? "");
  const dirty = fieldsDirty || photo !== null;

  if (!mounted) return null;
  if (me?.id !== initial.id) {
    return (
      <div className="mx-auto w-full max-w-xl px-5 pt-8">
        <BackLink href={`/u/${initial.id}`} label={initial.name} />
        <p className="mt-10 text-[15px] text-muted">You can only edit your own profile, on a device you’re signed in with.</p>
      </div>
    );
  }

  async function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // picking the same file again still fires
    if (!file) return;
    setError("");
    try {
      setCropping(await loadPhoto(file));
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const li = normaliseLinkedIn(linkedin);
    if (li === false) return setLinkedinError("Use your LinkedIn profile link, like linkedin.com/in/your-name");
    if (!names.name.trim() || saving) return;
    setSaving(true);
    setError("");
    const steps = [
      photo?.kind === "new" ? () => uploadAvatar(photo.blob) : null,
      photo?.kind === "remove" ? () => removeAvatar() : null,
      fieldsDirty
        ? () =>
            saveProfile({
              name: names.name.trim(),
              affiliation: names.affiliation.trim(),
              authorPid: names.authorPid,
              linkedin: li ?? "",
            })
        : null,
    ].filter((s): s is NonNullable<typeof s> => !!s);
    for (const step of steps) {
      const r = await step();
      if (!r.ok) {
        setSaving(false);
        return setError(r.error);
      }
    }
    // A full load, so no page anywhere keeps showing the old photo or name.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload on purpose: no cached page may show stale profile data
    window.location.assign(`/u/${initial.id}`);
  }

  return (
    <div className="mx-auto w-full max-w-lg px-5 pb-16 pt-5 sm:pt-8">
      <BackLink href={`/u/${initial.id}`} label={initial.name} />
      <h1 className="mt-6 font-serif text-[32px] leading-none tracking-[-0.015em] sm:text-[40px]">Edit profile</h1>

      <form onSubmit={save} className="mt-8">
        {/* Photo */}
        <p className="mb-2.5 text-[13px] font-medium">
          Photo <span className="font-normal text-faint">(optional)</span>
        </p>
        <div className="flex items-center gap-5">
          {shown ? (
            <img src={shown} alt="Your profile photo" className="h-20 w-20 shrink-0 rounded-full bg-line object-cover" />
          ) : (
            <Avatar name={names.name || initial.name} decorative className="h-20 w-20 text-xl" />
          )}
          <div className="flex flex-col items-start gap-1">
            <input ref={fileRef} type="file" accept="image/*" onChange={pickFile} className="sr-only" tabIndex={-1} aria-hidden />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-[13px] font-medium transition-[background-color,border-color,transform] hover:border-fg/40 hover:bg-fg/[0.04] active:scale-[0.97]"
            >
              <IconCamera width={16} height={16} />
              {shown ? "Change photo" : "Add photo"}
            </button>
            {shown && (
              <button
                type="button"
                onClick={() => setPhoto(initial.avatarUrl ? { kind: "remove" } : null)}
                className="rounded-full px-1 py-1 text-[13px] text-muted transition-colors hover:text-red-600"
              >
                Remove photo
              </button>
            )}
          </div>
        </div>

        <div className="mt-8">
          <NameFields value={names} onChange={setNames} size="md" />
        </div>

        <label htmlFor="linkedin" className="mb-1.5 mt-5 block text-[13px] font-medium">
          LinkedIn <span className="font-normal text-faint">(optional)</span>
        </label>
        <input
          id="linkedin"
          value={linkedin}
          onChange={(e) => {
            setLinkedin(e.target.value);
            setLinkedinError("");
          }}
          onBlur={() => {
            const v = normaliseLinkedIn(linkedin);
            if (v === false) setLinkedinError("Use your LinkedIn profile link, like linkedin.com/in/your-name");
            else setLinkedin(v ?? "");
          }}
          inputMode="url"
          autoComplete="url"
          placeholder="linkedin.com/in/your-name"
          aria-invalid={!!linkedinError}
          aria-describedby={linkedinError ? "li-err" : undefined}
          className={FORM_INPUT}
        />
        {linkedinError && (
          <p id="li-err" className="mt-1.5 text-[12px] text-red-600 dark:text-red-400">
            {linkedinError}
          </p>
        )}

        {error && (
          <p role="alert" className="mt-5 text-[13px] text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <div className="mt-8 flex items-center justify-end gap-2 border-t border-line pt-5">
          <Link
            href={`/u/${initial.id}`}
            className="rounded-full px-4 py-2 text-sm text-muted transition-colors hover:bg-fg/[0.06] hover:text-fg"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving || !dirty || !names.name.trim()}
            aria-busy={saving}
            className={`rounded-full bg-btn px-6 py-2 text-sm font-medium text-btn-fg transition-[opacity,transform] hover:opacity-85 active:scale-[0.97] ${
              saving ? "cursor-progress" : "disabled:opacity-40"
            }`}
          >
            <BusyLabel busy={saving} idle="Save" working="Saving…" />
          </button>
        </div>
      </form>

      <AvatarCropper
        photo={cropping}
        onCancel={() => setCropping(null)}
        onApply={async (blob) => {
          setPhoto({ kind: "new", blob, preview: URL.createObjectURL(blob) });
          setCropping(null);
          return null;
        }}
      />
    </div>
  );
}
