import { z } from "zod";
import { analysisInputSchema } from "./analysis-input";
import { createWorkloadsSchema, workloadLimits } from "./workload";

export function createHandoffSchema(catalogVersion: string, findModel: Parameters<typeof createWorkloadsSchema>[0]) {
  return z.strictObject({
    version: z.literal(1), catalogVersion: z.literal(catalogVersion), workloads: createWorkloadsSchema(findModel),
    optionsByWorkloadId: z.record(z.string().min(1).max(128), analysisInputSchema),
  }).superRefine(({ workloads, optionsByWorkloadId }, ctx) => {
    const ids = new Set(workloads.map(({ id }) => id));
    const keys = Object.keys(optionsByWorkloadId);
    if (keys.length > workloadLimits.lines || keys.some((id) => !ids.has(id)))
      ctx.addIssue({ code: "custom", path: ["optionsByWorkloadId"], message: "Options must belong to a reviewed workload." });
  });
}
