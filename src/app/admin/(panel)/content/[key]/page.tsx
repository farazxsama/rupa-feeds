import type { Metadata } from "next";
import dynamic from "next/dynamic";
import { notFound } from "next/navigation";
import { DOCS, isDocKey } from "@/content/registry";
import { FormSkeleton } from "@/components/admin/ui";

const DocEditor = dynamic(() => import("@/components/admin/DocEditor"), { loading: () => <FormSkeleton rows={8} /> });

type Props = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { key } = await params;
  return { title: isDocKey(key) ? DOCS[key].label : "Not found" };
}

export default async function ContentPage({ params }: Props) {
  const { key } = await params;
  if (!isDocKey(key)) notFound();
  return <DocEditor key={key} docKey={key} />;
}
