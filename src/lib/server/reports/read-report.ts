import { cache } from "react";
import { publicIdSchema } from "../../domain/public-report";
import { reportStore } from "./store";

export const loadReport = cache(async (id: string) => {
  if (!publicIdSchema.safeParse(id).success) return { status: "missing" as const };
  try {
    const store = reportStore();
    if (!store) return { status: "unavailable" as const };
    const record = await store.read(id);
    return record ? { status: "found" as const, record } : { status: "missing" as const };
  } catch {
    return { status: "unavailable" as const };
  }
});
