import type { Source } from "@/lib/catalog/types";

export type ResultCatalog = {
  version: string;
  models: Record<string, { name: string; provider: string; checkedAt: string }>;
  sources: Record<string, Source>;
};
