import type { CreationMeta } from "@/lib/server/store/types";

export function todayPackKey(creation: Pick<CreationMeta, "createdAt">, dateKey: string): boolean {
  return creation.createdAt.slice(0, 10) === dateKey;
}
