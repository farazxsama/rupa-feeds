import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { notFound } from "next/navigation";
import { COLLECTIONS, isCollectionName } from "@/content/registry";
import { ListSkeleton } from "@/components/admin/skeletons";

const CollectionManager = dynamic(() => import("@/components/admin/CollectionManager"), { loading: () => <ListSkeleton /> });

type Props = { params: Promise<{ name: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  return { title: isCollectionName(name) ? COLLECTIONS[name].label : "Not found" };
}

export default async function CollectionPage({ params }: Props) {
  const { name } = await params;
  if (!isCollectionName(name)) notFound();
  return <CollectionManager key={name} name={name} />;
}
