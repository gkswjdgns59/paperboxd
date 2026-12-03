import { BackBone, Bone, PosterBone, SectionBone, SkeletonPage, TextBones } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonPage label="Loading paper" className="mx-auto w-full max-w-4xl px-5 pt-5 sm:pt-8">
      <BackBone />
      <div className="mt-5 grid grid-cols-[1fr_30%] gap-5 sm:mt-8 sm:grid-cols-[1fr_220px] sm:gap-12">
        <div className="min-w-0">
          <Bone className="h-3 w-16 rounded" />
          <Bone className="mt-3 h-7 w-full rounded sm:h-10" />
          <Bone className="mt-2 h-7 w-4/5 rounded sm:h-10" />
          <Bone className="mt-2 h-7 w-1/2 rounded sm:h-10" />
          <Bone className="mt-6 h-4 w-28 rounded" />
          <Bone className="mt-6 h-24 max-w-md rounded-xl max-sm:hidden" />
        </div>
        <PosterBone />
      </div>
      <Bone className="mt-5 h-24 rounded-xl sm:hidden" />
      <SectionBone className="mt-14" />
      <div className="mt-5 flex gap-5 overflow-hidden sm:gap-6">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="flex w-28 shrink-0 flex-col items-center">
            <Bone className="h-14 w-14 rounded-full sm:h-16 sm:w-16" />
            <Bone className="mt-2.5 h-3 w-20 rounded" />
            <Bone className="mt-1.5 h-2.5 w-16 rounded" />
          </div>
        ))}
      </div>
      <SectionBone className="mt-10" />
      <TextBones lines={5} className="mt-5 max-w-[62ch]" />
    </SkeletonPage>
  );
}
