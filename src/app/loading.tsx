import { Bone, ListGridBone, PosterBone, SkeletonPage } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonPage label="Loading Paperboxd" className="mx-auto w-full max-w-5xl px-5">
      <div className="flex flex-col items-center pb-16 pt-16 sm:pb-24 sm:pt-28">
        <Bone className="h-9 w-[min(80%,560px)] rounded sm:h-14" />
        <Bone className="mt-5 h-4 w-[min(60%,340px)] rounded" />
        <Bone className="mt-8 h-10 w-52 rounded-full" />
      </div>
      <div className="border-t border-line pt-4">
        <Bone className="h-3.5 w-24 rounded" />
      </div>
      <ul className="mt-5 mb-14 grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-4">
        {Array.from({ length: 10 }, (_, i) => (
          <li key={i} className={i >= 6 ? "max-sm:hidden" : ""}>
            <PosterBone />
            <Bone className="mt-2 h-3 w-4/5 rounded" />
          </li>
        ))}
      </ul>
      <div className="border-t border-line pt-4">
        <Bone className="h-3.5 w-24 rounded" />
      </div>
      <div className="mt-5">
        <ListGridBone count={3} />
      </div>
    </SkeletonPage>
  );
}
