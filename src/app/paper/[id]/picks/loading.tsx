import { BackBone, Bone, SkeletonPage } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonPage label="Loading people" className="mx-auto w-full max-w-2xl px-5 pt-5 sm:pt-8">
      <BackBone />
      <h1 className="mt-6 font-serif text-[32px] leading-none tracking-[-0.015em] sm:text-[40px]">Picked by</h1>
      <Bone className="mt-4 h-3.5 w-4/5 rounded" />
      <ul className="mt-8 divide-y divide-line border-y border-line">
        {Array.from({ length: 5 }, (_, i) => (
          <li key={i} className="flex items-center gap-4 py-3.5">
            <Bone className="h-11 w-11 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <Bone className="h-3.5 w-2/5 rounded" />
              <Bone className="mt-2 h-3 w-1/3 rounded" />
            </div>
          </li>
        ))}
      </ul>
    </SkeletonPage>
  );
}
