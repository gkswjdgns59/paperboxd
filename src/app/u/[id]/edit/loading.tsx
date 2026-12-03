import { BackBone, Bone, SkeletonPage } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonPage label="Loading profile editor" className="mx-auto w-full max-w-lg px-5 pt-5 sm:pt-8">
      <BackBone />
      <Bone className="mt-6 h-8 w-48 rounded sm:h-10" />
      <div className="mt-8 flex items-center gap-5">
        <Bone className="h-20 w-20 shrink-0 rounded-full" />
        <Bone className="h-9 w-32 rounded-full" />
      </div>
      {[0, 1, 2].map((i) => (
        <div key={i} className="mt-7">
          <Bone className="h-3 w-20 rounded" />
          <Bone className="mt-2.5 h-11 w-full rounded-lg" />
        </div>
      ))}
      <Bone className="mt-8 h-10 w-24 rounded-full" />
    </SkeletonPage>
  );
}
