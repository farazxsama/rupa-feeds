import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { GridSkeleton } from "@/components/admin/skeletons";

export const metadata: Metadata = { title: "Media library" };

const MediaLibrary = dynamic(() => import("@/components/admin/MediaLibrary"), { loading: () => <GridSkeleton /> });

export default function MediaPage() {
  return <MediaLibrary />;
}
