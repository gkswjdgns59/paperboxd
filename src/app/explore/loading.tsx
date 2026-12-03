import { Bone, ListGridBone, SkeletonPage } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonPage label="Loading lists" className="mx-auto w-full max-w-5xl px-5 pt-10 sm:pt-14">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="font-serif text-[36px] leading-none tracking-[-0.015em] sm:text-[44px]">Explore</h1>
        <Bone className="h-10 w-full rounded sm:w-72" />
      </div>
      <div className="mt-8">
        <ListGridBone />
      </div>
    </SkeletonPage>
  );
}
