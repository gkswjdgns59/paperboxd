import { CardBone, SkeletonPage } from "@/components/Skeleton";

export default function Loading() {
  return (
    <SkeletonPage label="Loading Favorite Four">
      <CardBone />
    </SkeletonPage>
  );
}
