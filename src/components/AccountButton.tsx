"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Avatar from "./Avatar";
import NameFields, { type NameValue } from "./NameFields";
import Panel from "./Panel";
import { BusyLabel } from "./Skeleton";
import { IconClose } from "./icons";
import { firstName, profileExists, signIn, syncProfile, useProfile } from "@/lib/profile";

/** Header: "Sign in" when signed out; photo + name (→ your profile) when signed in. */
export default function AccountButton() {
  const profile = useProfile();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the profile lives in localStorage
    setMounted(true);
    // Profiles saved before they reached the server get their id now.
    void syncProfile();
  }, []);

  // Other parts of the app (e.g. the public toggle) can ask for sign-in.
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("paperboxd:signin", show);
    return () => window.removeEventListener("paperboxd:signin", show);
  }, []);

  if (!mounted) return <span className="h-8 w-[66px]" aria-hidden />;

  return (
    <>
      {profile ? (
        <Link
          href={profile.id ? `/u/${profile.id}` : "/me"}
          className="ml-1 flex h-8 min-w-0 items-center gap-2 rounded-full py-0.5 pl-0.5 pr-0.5 transition-colors hover:bg-fg/[0.06] min-[520px]:pr-3"
          aria-label={`Your profile: ${profile.name}`}
        >
          <Avatar name={profile.name} src={profile.avatarUrl} decorative className="h-7 w-7 text-[11px]" />
          <span className="max-w-[7.5rem] truncate text-[13px] font-medium max-[519px]:hidden sm:text-sm">
            {firstName(profile.name)}
          </span>
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="ml-1 h-8 whitespace-nowrap rounded-full border border-line px-2.5 text-[13px] min-[380px]:px-3 font-medium transition-[background-color,border-color,transform] hover:border-fg/40 hover:bg-fg/[0.04] active:scale-[0.97] sm:text-sm"
        >
          Sign in
        </button>
      )}
      <SignInPanel open={open} onClose={() => setOpen(false)} />
    </>
  );
}

function SignInPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const nameRef = useRef<HTMLInputElement>(null);
  const passRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState<NameValue>({ name: "", affiliation: "", authorPid: null });
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  // Whether this name already has a profile (null: not known yet).
  const [exists, setExists] = useState<boolean | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- start each sign-in fresh
    setValue({ name: "", affiliation: "", authorPid: null });
    setPassword("");
    setShowPassword(false);
    setError("");
  }, [open]);

  // Ask once the name settles, to show "Create a password" or "Password".
  useEffect(() => {
    const name = value.name.trim();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset while the name changes
    setExists(null);
    if (name.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => setExists(await profileExists(name, value.authorPid, ctrl.signal)), 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [value.name, value.authorPid]);

  const ready = !!value.name.trim() && password.length >= 4;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const name = value.name.trim().slice(0, 60);
    if (!name || !ready || busy) return;
    setBusy(true);
    setError("");
    const r = await signIn({ name, affiliation: value.affiliation.trim().slice(0, 120), authorPid: value.authorPid, password });
    setBusy(false);
    if (r.ok) return onClose();
    setError(r.error);
    if (r.code === "wrong_password" || r.code === "password_needed") {
      setExists(true);
      passRef.current?.select();
    }
  }

  return (
    <Panel open={open} onClose={onClose} label="Sign in" initialFocus={nameRef} full>
      <form onSubmit={submit} className="relative px-5 pb-8 pt-5 sm:pb-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-fg/[0.06] hover:text-fg"
        >
          <IconClose width={18} height={18} />
        </button>
        <h2 className="font-serif text-2xl leading-tight">Sign in</h2>
        <p className="mt-1 text-[13px] text-muted">New here? Signing in makes your profile. You can add a photo later.</p>
        <div className="mt-3">
          <NameFields value={value} onChange={setValue} nameRef={nameRef} />
        </div>
        <div className="relative">
          <input
            ref={passRef}
            type={showPassword ? "text" : "password"}
            name="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError("");
            }}
            placeholder={exists === false ? "Create a password" : "Password"}
            aria-label={exists === false ? "Create a password" : "Password"}
            aria-describedby="pw-hint"
            aria-invalid={!!error}
            autoComplete={exists === false ? "new-password" : "current-password"}
            minLength={4}
            maxLength={200}
            required
            className="mt-1 w-full border-b border-field bg-transparent py-3 pr-14 text-[16px] outline-none placeholder:text-faint focus:border-fg focus-visible:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-pressed={showPassword}
            className="absolute right-0 top-1/2 -translate-y-1/2 rounded-full px-2 py-1 text-[12px] text-muted transition-colors hover:text-fg"
          >
            {showPassword ? "Hide" : "Show"}
          </button>
        </div>
        <p id="pw-hint" className="mt-1.5 text-[12px] text-faint">
          {exists === true
            ? "Welcome back. Enter the password you chose."
            : exists === false
              ? "At least 4 characters. You’ll need it to sign in on other devices."
              : "New here? Choose one with at least 4 characters."}
        </p>
        {error && (
          <p role="alert" className="mt-3 text-[13px] text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
        <div className="flex items-center justify-end gap-2 pt-5">
          <button
            type="submit"
            disabled={busy || !ready}
            aria-busy={busy}
            className={`rounded-full bg-btn px-5 py-2 text-sm font-medium text-btn-fg transition-[opacity,transform] hover:opacity-85 active:scale-[0.97] ${
              busy ? "cursor-progress" : "disabled:opacity-40"
            }`}
          >
            <BusyLabel busy={busy} idle={exists === false ? "Create profile" : "Sign in"} working={exists === false ? "Creating…" : "Signing in…"} />
          </button>
        </div>
      </form>
    </Panel>
  );
}
