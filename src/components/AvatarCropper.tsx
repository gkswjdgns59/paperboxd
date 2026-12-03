"use client";

/* eslint-disable @next/next/no-img-element -- local preview of the picked photo */

import { useCallback, useEffect, useRef, useState } from "react";
import Panel from "./Panel";
import { BusyLabel } from "./Skeleton";
import { IconClose } from "./icons";

const V = 280; // crop window, CSS px
const OUT = 512; // stored photo, px
const MAX_ZOOM = 4;
const MAX_INPUT = 30 * 1024 * 1024;
const MAX_EDGE = 2048; // big camera photos are scaled down first (memory on phones)

export type Loaded = { url: string; w: number; h: number };

/**
 * Reads a picked photo. Browsers apply the camera's EXIF rotation when they
 * draw an image, so the result is upright. iPhones hand over HEIC photos as
 * JPEG to `accept="image/*"` inputs; anything still undecodable is rejected
 * with a friendly message.
 */
export async function loadPhoto(file: File): Promise<Loaded> {
  if (file.size > MAX_INPUT) throw new Error("That photo is over 30 MB. Please pick a smaller one.");
  if (file.type && !file.type.startsWith("image/")) throw new Error("Please pick an image file.");
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    await img.decode();
    const { naturalWidth: w, naturalHeight: h } = img;
    if (!w || !h) throw new Error();
    if (Math.min(w, h) < 64) throw new Error("That photo is too small. Please pick one at least 64 px wide.");
    const k = Math.min(1, MAX_EDGE / Math.max(w, h));
    const c = document.createElement("canvas");
    c.width = Math.round(w * k);
    c.height = Math.round(h * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.92));
    if (!blob) throw new Error();
    return { url: URL.createObjectURL(blob), w: c.width, h: c.height };
  } catch (e) {
    const msg = (e as Error).message;
    throw new Error(msg || "This photo format isn’t supported here. Please try a JPEG or PNG.");
  } finally {
    URL.revokeObjectURL(src);
  }
}

type View = { z: number; x: number; y: number };

export default function AvatarCropper({
  photo,
  onCancel,
  onApply,
}: {
  photo: Loaded | null;
  onCancel: () => void;
  /** Gets the cropped 512×512 JPEG; resolve with an error message to stay open. */
  onApply: (blob: Blob) => Promise<string | null>;
}) {
  const base = photo ? V / Math.min(photo.w, photo.h) : 1;
  const [view, setView] = useState<View>({ z: 1, x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ d: number; z: number } | null>(null);
  const zoomRef = useRef<HTMLInputElement>(null);

  const clamp = useCallback(
    (v: View): View => {
      if (!photo) return v;
      const z = Math.min(MAX_ZOOM, Math.max(1, v.z));
      const dw = photo.w * base * z;
      const dh = photo.h * base * z;
      return { z, x: Math.min(0, Math.max(V - dw, v.x)), y: Math.min(0, Math.max(V - dh, v.y)) };
    },
    [photo, base],
  );

  // Start centred.
  useEffect(() => {
    if (!photo) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset for each new photo
    setView({ z: 1, x: (V - photo.w * base) / 2, y: (V - photo.h * base) / 2 });
    setError("");
    setBusy(false);
  }, [photo, base]);

  /** Zoom keeping the centre of the window fixed. */
  const zoomTo = useCallback(
    (z: number) =>
      setView((v) => {
        const nz = Math.min(MAX_ZOOM, Math.max(1, z));
        const cx = (V / 2 - v.x) / v.z;
        const cy = (V / 2 - v.y) / v.z;
        return clamp({ z: nz, x: V / 2 - cx * nz, y: V / 2 - cy * nz });
      }),
    [clamp],
  );

  function onPointerDown(e: React.PointerEvent) {
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { d: Math.hypot(a.x - b.x, a.y - b.y), z: view.z };
    }
  }
  function onPointerMove(e: React.PointerEvent) {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, cur);
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      zoomTo((pinch.current.z * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.current.d);
    } else if (pointers.current.size === 1) {
      setView((v) => clamp({ ...v, x: v.x + cur.x - prev.x, y: v.y + cur.y - prev.y }));
    }
  }
  function onPointerUp(e: React.PointerEvent) {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
  }

  async function apply() {
    if (!photo || busy) return;
    setBusy(true);
    setError("");
    const img = new Image();
    img.src = photo.url;
    await img.decode().catch(() => undefined);
    const k = base * view.z;
    const c = document.createElement("canvas");
    c.width = OUT;
    c.height = OUT;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, OUT, OUT);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, -view.x / k, -view.y / k, V / k, V / k, 0, 0, OUT, OUT);
    let blob: Blob | null = null;
    for (const q of [0.9, 0.8, 0.65]) {
      blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
      if (blob && blob.size < 900_000) break;
    }
    if (!blob) {
      setBusy(false);
      return setError("Couldn’t prepare the photo. Please try another one.");
    }
    const err = await onApply(blob);
    setBusy(false);
    if (err) setError(err);
  }

  const step = 24;
  return (
    <Panel open={!!photo} onClose={onCancel} label="Adjust your photo" center initialFocus={zoomRef}>
      <div className="relative px-5 pb-5 pt-5">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-fg/[0.06] hover:text-fg"
        >
          <IconClose width={18} height={18} />
        </button>
        <h2 className="font-serif text-2xl leading-tight">Adjust your photo</h2>
        <p className="mt-1 text-[13px] text-muted">Drag to move, pinch or use the slider to zoom.</p>

        {photo && (
          <div
            role="group"
            aria-label="Crop area. Use the arrow keys to move the photo."
            tabIndex={0}
            onKeyDown={(e) => {
              const d = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
              if (d) {
                e.preventDefault();
                setView((v) => clamp({ ...v, x: v.x + d[0], y: v.y + d[1] }));
              } else if (e.key === "+" || e.key === "=") zoomTo(view.z + 0.2);
              else if (e.key === "-") zoomTo(view.z - 0.2);
            }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onWheel={(e) => zoomTo(view.z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))}
            className="relative mx-auto mt-4 cursor-grab touch-none select-none overflow-hidden rounded-lg bg-black active:cursor-grabbing"
            style={{ width: V, height: V }}
          >
            <img
              src={photo.url}
              alt="Your photo, being cropped"
              draggable={false}
              className="absolute left-0 top-0 max-w-none origin-top-left"
              style={{
                width: photo.w * base,
                height: photo.h * base,
                transform: `translate(${view.x}px, ${view.y}px) scale(${view.z})`,
              }}
            />
            {/* Circle guide: how the photo will appear across the site. */}
            <div aria-hidden className="pointer-events-none absolute inset-0 rounded-full shadow-[0_0_0_200px_rgba(0,0,0,.55)] ring-1 ring-white/60" />
          </div>
        )}

        <label className="mx-auto mt-4 flex max-w-[280px] items-center gap-3 text-[12px] text-muted">
          Zoom
          <input
            ref={zoomRef}
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={view.z}
            onChange={(e) => zoomTo(Number(e.target.value))}
            className="w-full accent-[var(--fg)]"
          />
        </label>

        {error && (
          <p role="alert" className="mt-3 text-center text-[13px] text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full px-4 py-2 text-sm text-muted transition-colors hover:bg-fg/[0.06] hover:text-fg"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={apply}
            disabled={busy}
            aria-busy={busy}
            className={`rounded-full bg-btn px-5 py-2 text-sm font-medium text-btn-fg transition-[opacity,transform] hover:opacity-85 active:scale-[0.97] ${
              busy ? "cursor-progress" : ""
            }`}
          >
            <BusyLabel busy={busy} idle="Use photo" working="Preparing…" />
          </button>
        </div>
      </div>
    </Panel>
  );
}
