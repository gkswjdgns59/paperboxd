"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import CardStage from "@/components/CardStage";
import Panel from "@/components/Panel";
import PosterFrame, { usePoster } from "@/components/PosterFrame";
import { EmptySlot, FilledSlot } from "@/components/PosterSlot";
import SearchPanel from "@/components/SearchPanel";
import ShareCard from "@/components/ShareCard";
import SourceSelect from "@/components/SourceSelect";
import {
  IconArrowUpRight,
  IconCheck,
  IconClose,
  IconDownload,
  IconLink,
  IconQr,
  IconShare,
  IconSwap,
  IconTrash,
} from "@/components/icons";
import { getMyList, setMyList, useMyList } from "@/lib/mylist";
import { firstName, requestSignIn, useProfile } from "@/lib/profile";
import { shareUrl, useDraft } from "@/lib/store";
import { nameKeyOf } from "@/lib/types";
import type { PaperSummary } from "@/lib/types";

export default function Builder() {
  const profile = useProfile();
  const who = profile ? nameKeyOf(profile.name) : "";
  const { draft, ready, update, setSource } = useDraft(who);
  const [searchSlot, setSearchSlot] = useState<number | null>(null);
  const [sheetSlot, setSheetSlot] = useState<number | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  const [canShare, setCanShare] = useState(false);
  const captureRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- window is only available after mount
    setOrigin(window.location.origin);

    // Most desktop browsers have no system share sheet; there "Copy link" does the job.
    setCanShare(typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches);
  }, []);

  // Opened from a list page ("Edit"): show that collection once the lists load.
  useEffect(() => {
    if (!ready) return;
    const t = new URLSearchParams(window.location.search).get("t");
    if (t === "chi" || t === "all") setSource(t);
  }, [ready, who, setSource]);

  const name = profile ? firstName(profile.name) : "";
  const title = name ? `${name}’s Favorite Four` : "Favorite Four";
  const complete = draft.slots.every(Boolean);
  const ids = draft.slots.filter((s): s is PaperSummary => !!s).map((s) => s.id);
  const mine = useMyList(who, draft.source);
  const [savedKey, setSavedKey] = useState("");

  // Publish (or update) this browser's list once it is complete and signed in.
  const listKey = JSON.stringify([ids, draft.source, profile?.name, profile?.affiliation, mine.isPublic]);
  useEffect(() => {
    if (!ready || !complete || !profile?.name || !mine.token) return;
    const t = setTimeout(async () => {
      const m = getMyList(who, draft.source);
      const res = await fetch("/api/list", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: m.id,
          token: m.token,
          name: profile.name,
          affiliation: profile.affiliation,
          source: draft.source,
          paperIds: ids,
          isPublic: m.isPublic,
        }),
      }).catch(() => null);
      const data = res?.ok ? ((await res.json()) as { id?: string }) : null;
      if (data?.id) {
        if (data.id !== m.id) setMyList(who, draft.source, { id: data.id });
        setSavedKey(listKey);
      }
    }, 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- listKey captures every input
  }, [ready, complete, listKey, mine.token]);

  const published = mine.isPublic && !!mine.id && savedKey === listKey;
  const url = !origin ? "" : published ? `${origin}/l/${mine.id}` : shareUrl(origin, draft, name);
  const sheetPaper = sheetSlot !== null ? draft.slots[sheetSlot] : null;
  const sheetPoster = usePoster(sheetPaper?.id, false);

  function put(slot: number, p: PaperSummary | null) {
    update((d) => {
      const slots = [...d.slots] as typeof d.slots;
      slots[slot] = p;
      return { ...d, slots };
    });
  }

  const [toast, setToast] = useState<{ text: string; n: number } | null>(null);
  const [saving, setSaving] = useState(false);
  const [exportItems, setExportItems] = useState<{ paper: PaperSummary; src: string | null }[] | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const qrRef = useRef<HTMLDivElement>(null);
  const qrTitleRef = useRef<HTMLParagraphElement>(null);

  async function saveQr() {
    const node = qrRef.current;
    if (!node) return;
    const { toPng } = await import("html-to-image");
    const a = document.createElement("a");
    a.href = await toPng(node, { pixelRatio: 4 });
    a.download = "favorite-four-qr.png";
    a.click();
    say("QR saved");
  }

  function say(text: string) {
    setToast({ text, n: Date.now() });
  }

  // Keyboard and screen-reader users: picking or removing a paper replaces the
  // focused slot, so move focus somewhere sensible and say what happened.
  const gridRef = useRef<HTMLDivElement>(null);
  const [srNote, setSrNote] = useState("");
  function afterSlotChange(slot: number, note: string) {
    setSrNote(note);
    // After React has re-rendered the slots and the search panel has closed.
    requestAnimationFrame(() => {
      const grid = gridRef.current;
      const next =
        grid?.querySelector<HTMLButtonElement>("button[data-slot-add]:not(:disabled)") ??
        grid?.querySelector<HTMLButtonElement>(`button[data-slot="${slot}"]`);
      next?.focus();
    });
  }
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      say("Link copied");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("Copy this link", url);
    }
  }

  async function share() {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ title, url });
      say("Shared");
    } catch {
      /* cancelled */
    }
  }

  /**
   * Builds the story card: fetches each film poster as a data URL first (so the
   * export never races image loading or CORS), renders the card off-screen,
   * then rasterises it. Phones get the system share sheet with the image file.
   */
  async function download() {
    if (saving) return;
    setSaving(true);
    try {
      const papers = draft.slots.filter((x): x is PaperSummary => !!x);
      const items = await Promise.all(
        papers.map(async (paper) => {
          const info = (await fetch(`/api/poster?id=${encodeURIComponent(paper.id)}`)
            .then((r) => r.json())
            .catch(() => null)) as { status: string; url?: string } | null;
          const src = info?.status === "ready" && info.url ? await asDataUrl(info.url).catch(() => null) : null;
          return { paper, src };
        }),
      );
      flushSync(() => setExportItems(items));
      const node = cardRef.current;
      if (!node) throw new Error("no card");
      await Promise.all([...node.querySelectorAll("img")].map((i) => i.decode().catch(() => undefined)));
      await document.fonts.ready;

      const { toBlob } = await import("html-to-image");
      // Safari sometimes drops images on the first pass; the second is reliable.
      await toBlob(node, { pixelRatio: 2 });
      const blob = await toBlob(node, { pixelRatio: 2 });
      if (!blob) throw new Error("empty image");
      const file = new File([blob], "favorite-four.png", { type: "image/png" });

      if (canShare && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title });
          say("Shared");
        } catch {
          /* cancelled */
        }
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
        say("Image saved");
      }
    } catch {
      say("Couldn’t save the image");
    } finally {
      setExportItems(null);
      setSaving(false);
    }
  }

  const actions = (
    <div className="flex items-center gap-1 sm:gap-2" role="group" aria-label="Share your Favorite Four">
      {canShare && (
        <Action label="Share" hint="Share via your apps" onClick={share} disabled={!complete}>
          <IconShare />
        </Action>
      )}
      <Action label={copied ? "Link copied" : "Copy link"} hint="Copy a link to this page" onClick={copy} disabled={!complete}>
        {copied ? <IconCheck className="animate-[pop_.3s_ease-out]" /> : <IconLink />}
      </Action>
      <Action label="QR code" hint="Show a QR code" onClick={() => setQrOpen(true)} disabled={!complete}>
        <IconQr />
      </Action>
      <Action label={canShare ? "Share card" : "Save card"} hint="Save the card as an image" onClick={download} disabled={!complete || saving}>
        {saving ? (
          <span className="block h-4 w-4 rounded-full border-[1.5px] border-fg/25 border-t-fg motion-safe:animate-spin" />
        ) : (
          <IconDownload />
        )}
      </Action>
      <span className="mx-1.5 h-5 w-px bg-line" aria-hidden />
      <PublicSwitch
        on={!!profile && mine.isPublic}
        hint={!profile ? "Sign in to show it in Explore" : mine.isPublic ? "Shown in Explore" : "Only people with the link"}
        onToggle={() => {
          if (!profile) return requestSignIn();
          setMyList(who, draft.source, { isPublic: !mine.isPublic });
          say(mine.isPublic ? "Now private" : "Now public in Explore");
        }}
      />
    </div>
  );

  return (
    <>
      <CardStage
        theme={draft.source}
        title={title}
        captureRef={captureRef}
        right={
          <div data-capture-ignore>
            <SourceSelect value={draft.source} onChange={setSource} />
          </div>
        }
        bottom={actions}
      >
        <div className="four-grid" ref={gridRef}>
          {draft.slots.map((p, i) =>
            p ? (
              <FilledSlot
                key={p.id}
                paper={p}
                index={i}
                generate
                onOpen={() => setSheetSlot(i)}
                onReplace={() => setSearchSlot(i)}
                onRemove={() => {
                  put(i, null);
                  afterSlotChange(i, `Removed paper ${i + 1}.`);
                }}
              />
            ) : (
              <EmptySlot key={`empty-${i}`} index={i} disabled={!ready} onAdd={() => setSearchSlot(i)} />
            ),
          )}
        </div>
      </CardStage>

      <SearchPanel
        open={searchSlot !== null}
        source={draft.source}
        excludeIds={ids}
        onPick={(p) => {
          if (searchSlot !== null) {
            put(searchSlot, p);
            afterSlotChange(searchSlot, `Added “${p.title}” as paper ${searchSlot + 1}.`);
          }
          setSearchSlot(null);
        }}
        onClose={() => setSearchSlot(null)}
      />

      {/* Touch: tapping a poster opens this sheet */}
      <Panel open={sheetPaper !== null} onClose={() => setSheetSlot(null)} label={sheetPaper?.title ?? "Paper"}>
        {sheetPaper && sheetSlot !== null && (
          <div className="px-5 pb-6 pt-4">
            <div className="flex gap-4">
              <div className="w-[72px] shrink-0">
                <PosterFrame paper={sheetPaper} poster={sheetPoster} />
              </div>
              <div className="min-w-0 pt-0.5">
                <p className="line-clamp-3 font-serif text-lg leading-snug">{sheetPaper.title}</p>
                <p className="mt-1.5 line-clamp-2 text-[13px] text-muted">
                  {sheetPaper.authors.slice(0, 3).join(", ")}
                  {sheetPaper.authors.length > 3 ? " et al." : ""}
                </p>
              </div>
            </div>
            {sheetPoster.status === "ready" && sheetPoster.synopsis && (
              <p className="mt-4 text-[14px] leading-relaxed text-fg/80">{sheetPoster.synopsis}</p>
            )}
            <div className="mt-5 grid grid-cols-3 gap-2 text-[13px]">
              <Link
                href={`/paper/${sheetPaper.id}`}
                className="flex flex-col items-center gap-1.5 rounded-xl bg-fg/[0.04] py-3 transition-[background-color,transform] hover:bg-fg/[0.08] active:scale-[0.97]"
              >
                <IconArrowUpRight />
                Details
              </Link>
              <button
                type="button"
                onClick={() => {
                  const s = sheetSlot;
                  setSheetSlot(null);
                  setSearchSlot(s);
                }}
                className="flex flex-col items-center gap-1.5 rounded-xl bg-fg/[0.04] py-3 transition-[background-color,transform] hover:bg-fg/[0.08] active:scale-[0.97]"
              >
                <IconSwap />
                Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  put(sheetSlot, null);
                  setSheetSlot(null);
                }}
                className="flex flex-col items-center gap-1.5 rounded-xl bg-fg/[0.04] py-3 transition-[background-color,transform] hover:bg-fg/[0.08] active:scale-[0.97]"
              >
                <IconTrash />
                Remove
              </button>
            </div>
          </div>
        )}
      </Panel>

      <Panel open={qrOpen} onClose={() => setQrOpen(false)} label="QR code" center initialFocus={qrTitleRef}>
        <div className="relative flex flex-col items-center px-7 pb-7 pt-7 text-center">
          <button
            type="button"
            onClick={() => setQrOpen(false)}
            aria-label="Close"
            className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-fg/[0.06] hover:text-fg"
          >
            <IconClose width={18} height={18} />
          </button>
          <p ref={qrTitleRef} tabIndex={-1} className="max-w-[16rem] font-serif text-[22px] leading-tight tracking-[-0.01em] outline-none">
            {title}
          </p>
          <div ref={qrRef} className="mt-5 rounded-2xl bg-white p-4">
            {url && (
              <QRCodeSVG
                value={url}
                size={200}
                level="M"
                marginSize={0}
                fgColor={draft.source === "chi" ? "#2a3d6d" : "#1b1b19"}
                title="QR code for this Favorite Four"
              />
            )}
          </div>
          <p className="mt-3 max-w-full truncate text-[12px] text-muted">{url.replace(/^https?:\/\//, "")}</p>
          <div className="mt-6 grid w-full grid-cols-2 gap-2 text-sm font-medium">
            <button
              type="button"
              onClick={copy}
              className="flex items-center justify-center gap-2 rounded-full bg-fg/[0.07] py-2.5 transition-[background-color,transform] hover:bg-fg/[0.12] active:scale-[0.97]"
            >
              {copied ? <IconCheck width={16} height={16} /> : <IconLink width={16} height={16} />}
              {copied ? "Copied" : "Copy link"}
            </button>
            <button
              type="button"
              onClick={saveQr}
              className="flex items-center justify-center gap-2 rounded-full bg-btn py-2.5 text-btn-fg transition-[opacity,transform] hover:opacity-85 active:scale-[0.97]"
            >
              <IconDownload width={16} height={16} />
              Save QR
            </button>
          </div>
        </div>
      </Panel>

      <p className="sr-only" aria-live="polite">
        {srNote}
      </p>

      {/* Toast */}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center">
        {toast && (
          <span
            key={toast.n}
            className="animate-[toast_2.2s_ease-out_forwards] rounded-full bg-fg px-4 py-2 text-sm font-medium text-bg shadow-lg"
          >
            {toast.text}
          </span>
        )}
      </div>

      {/* Off-screen story card for "Save image" */}
      {exportItems && (
        <div aria-hidden className="pointer-events-none fixed left-[-10000px] top-0">
          <ShareCard
            ref={cardRef}
            theme={draft.source}
            title={title}
            items={exportItems}
            link={url.replace(/^https?:\/\//, "").replace(/\?.*$/, "")}
          />
        </div>
      )}
    </>
  );
}

function Tip({ text }: { text: string }) {
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute bottom-full left-1/2 mb-2 hidden -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-md bg-fg px-2.5 py-1.5 text-[12px] font-medium text-bg opacity-0 shadow-md transition-all duration-150 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 [@media(hover:hover)]:block"
    >
      {text}
    </span>
  );
}

function Action({
  label,
  hint,
  onClick,
  disabled,
  children,
}: {
  label: string;
  hint: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="group relative flex h-11 w-11 items-center justify-center rounded-full text-fg transition-[background-color,transform] duration-150 hover:bg-fg/[0.07] active:scale-90 disabled:text-fg/20 disabled:hover:bg-transparent disabled:active:scale-100"
    >
      {children}
      {!disabled && <Tip text={hint} />}
    </button>
  );
}

function PublicSwitch({ on, hint, onToggle }: { on: boolean; hint: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Public"
      onClick={onToggle}
      className="group relative flex h-11 items-center gap-2 rounded-full px-2 text-sm text-fg transition-colors hover:bg-fg/[0.07]"
    >
      <span
        aria-hidden
        className={`relative h-6 w-10 rounded-full transition-colors duration-200 ${on ? "bg-btn" : "bg-fg/20"}`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-[left] duration-200 ${
            on ? "left-[18px]" : "left-0.5"
          }`}
        />
      </span>
      Public
      <Tip text={hint} />
    </button>
  );
}

async function asDataUrl(url: string): Promise<string> {
  const blob = await fetch(url, { mode: "cors" }).then((r) => {
    if (!r.ok) throw new Error(String(r.status));
    return r.blob();
  });
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = reject;
    fr.readAsDataURL(blob);
  });
}
