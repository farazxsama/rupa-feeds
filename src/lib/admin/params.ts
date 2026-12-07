import "server-only";
import { ApiError } from "../api";
import { isCollectionName } from "@/content/registry";
import type { CollectionName } from "@/content/types";

export async function collectionOf(ctx: { params: Promise<{ name: string }> }): Promise<CollectionName> {
  const { name } = await ctx.params;
  if (!isCollectionName(name)) throw new ApiError(404, "UNKNOWN_COLLECTION", `There is no list called “${name}”.`);
  return name;
}
