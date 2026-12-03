import type { ReactNode } from "react";

/** One grey placeholder block with a soft shimmer. */
export function Bone({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`bone ${className}`} />;
}

/** Wraps a page-shaped skeleton: announced once, fades in only if loading takes a moment. */
export function SkeletonPage({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={`skeleton-page ${className}`}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** A film poster's shape. */
export function PosterBone({ className = "" }: { className?: string }) {
  return <Bone className={`aspect-[2/3] w-full rounded-[3px] ${className}`} />;
}

/** Lines of text; the last one shorter. */
export function TextBones({ lines = 2, className = "" }: { lines?: number; className?: string }) {
  return (
    <div className={`space-y-2 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <Bone key={i} className={`h-3 rounded ${i === lines - 1 && lines > 1 ? "w-2/3" : "w-full"}`} />
      ))}
    </div>
  );
}

/** "← Back to …" placeholder. */
export function BackBone() {
  return <Bone className="h-[22px] w-28 rounded-full" />;
}

/** Section heading over a hairline. */
export function SectionBone({ className = "" }: { className?: string }) {
  return (
    <div className={`border-b border-line pb-3 ${className}`}>
      <Bone className="h-3.5 w-28 rounded" />
    </div>
  );
}

/** A public list in a feed: four small posters, a name, an affiliation. */
export function ListCardBone() {
  return (
    <div>
      <div className="grid grid-cols-4 gap-1">
        {[0, 1, 2, 3].map((i) => (
          <PosterBone key={i} />
        ))}
      </div>
      <Bone className="mt-3 h-3.5 w-1/2 rounded" />
      <Bone className="mt-2 h-3 w-1/3 rounded" />
    </div>
  );
}

/** Grid of list cards (Explore, Home). */
export function ListGridBone({ count = 6 }: { count?: number }) {
  return (
    <ul className="grid grid-cols-1 gap-x-6 gap-y-9 min-[480px]:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className={i >= 2 ? "max-[479px]:hidden" : ""}>
          <ListCardBone />
        </li>
      ))}
    </ul>
  );
}

/** Profile / author page: back link, avatar, name, a section of posters. */
export function ProfileBone() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5 pt-5 sm:pt-8">
      <BackBone />
      <div className="mt-6 flex items-center gap-5 sm:mt-8 sm:gap-7">
        <Bone className="h-20 w-20 shrink-0 rounded-full sm:h-28 sm:w-28" />
        <div className="min-w-0 flex-1">
          <Bone className="h-8 w-3/5 rounded sm:h-11" />
          <Bone className="mt-3 h-3.5 w-2/5 rounded" />
          <Bone className="mt-4 h-9 w-28 rounded-full" />
        </div>
      </div>
      <SectionBone className="mt-12" />
      <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-3">
        {[0, 1, 2, 3].map((i) => (
          <PosterBone key={i} />
        ))}
      </div>
      <SectionBone className="mt-12" />
      <div className="mt-5 space-y-5">
        {[0, 1].map((i) => (
          <div key={i} className="flex gap-4">
            <Bone className="aspect-[2/3] w-14 shrink-0 rounded-[3px]" />
            <TextBones lines={3} className="flex-1 pt-1" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** The full-screen Favorite Four card. */
export function CardBone() {
  return (
    <div className="card-stage relative flex flex-col overflow-hidden">
      <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center px-4 sm:px-5">
        <div className="card-area flex min-h-0 w-full flex-1 items-center justify-center py-2 sm:py-4">
          <div className="card-body">
            <div className="flex h-8 items-center">
              <BackBone />
            </div>
            <div className="mb-2 flex h-9 items-center justify-between gap-3 sm:mb-4 sm:h-12">
              <Bone className="h-6 w-3/5 rounded sm:h-9" />
              <Bone className="h-3.5 w-16 rounded" />
            </div>
            <div className="four-grid">
              {[0, 1, 2, 3].map((i) => (
                <PosterBone key={i} />
              ))}
            </div>
          </div>
        </div>
        <div className="card-foot flex w-full shrink-0 flex-col items-center justify-start">
          <Bone className="h-10 w-44 rounded-full" />
        </div>
      </div>
    </div>
  );
}

/** A small spinning ring in the current text colour, for buttons that are working. */
export function Spinner({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`spinner ${className}`} />;
}

/**
 * A button's label while it works: spinner + text. The button stays fully
 * visible (not dimmed like a disabled one) so it reads as busy, not broken.
 */
export function BusyLabel({ busy, idle, working }: { busy: boolean; idle: string; working: string }) {
  return busy ? (
    <span className="inline-flex items-center justify-center gap-2">
      <Spinner />
      {working}
    </span>
  ) : (
    <>{idle}</>
  );
}
