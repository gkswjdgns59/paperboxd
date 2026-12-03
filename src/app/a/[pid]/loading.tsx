import { ProfileBone, SkeletonPage } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonPage label="Loading profile">
      <ProfileBone />
    </SkeletonPage>
  );
}
