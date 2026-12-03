import { Bone, SkeletonPage } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonPage label="Loading popular papers" className="mx-auto w-full max-w-3xl px-5 pt-10 sm:pt-14">
      <h1 className="font-serif text-[36px] leading-none tracking-[-0.015em] sm:text-[44px]">Popular</h1>
      <ol className="mt-8 divide-y divide-line border-y border-line">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="flex items-center gap-4 py-3.5 sm:gap-5">
            <Bone className="h-4 w-6 shrink-0 rounded" />
            <Bone className="aspect-[2/3] w-12 shrink-0 rounded-[3px] sm:w-14" />
            <div className="min-w-0 flex-1">
              <Bone className="h-4 w-11/12 rounded" />
              <Bone className="mt-2 h-3 w-1/3 rounded" />
            </div>
            <Bone className="h-3 w-10 shrink-0 rounded" />
          </li>
        ))}
      </ol>
    </SkeletonPage>
  );
}
