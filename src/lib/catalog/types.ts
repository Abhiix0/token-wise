import type { z } from "zod";
import type { catalogSchema, modelSchema, providerIdSchema, taskSchema } from "./schema";

export type Catalog = z.infer<typeof catalogSchema>;
export type Model = z.infer<typeof modelSchema>;
export type ProviderId = z.infer<typeof providerIdSchema>;
export type Task = z.infer<typeof taskSchema>;
export type Source = Catalog["sources"][number];
