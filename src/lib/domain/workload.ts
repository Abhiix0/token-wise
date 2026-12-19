import { z } from "zod";
import { providerIdSchema, taskSchema } from "../catalog/schema";
import type { Model } from "../catalog/types";

export const workloadLimits = { lines: 20, requests: 1_000_000_000, tokens: 2_000_000 } as const;

const count = z.number().int().nonnegative().max(workloadLimits.tokens);
const percentage = z.number().min(0).max(100);

export const workloadSchema = z.strictObject({
  id: z.string().trim().min(1).max(128),
  providerId: providerIdSchema,
  modelId: z.string().trim().min(1).max(128),
  monthlyRequests: z.number().int().nonnegative().max(workloadLimits.requests),
  averageInputTokens: count, averageOutputTokens: count,
  task: taskSchema,
  quality: z.enum(["must-stay-frontier", "good-enough", "cheapest-that-works"]),
  repeatedPrefixPercent: percentage,
  batchEligiblePercent: percentage,
}).superRefine((workload, ctx) => {
  if (workload.monthlyRequests > 0 && workload.averageInputTokens + workload.averageOutputTokens === 0)
    ctx.addIssue({ code: "custom", path: ["averageInputTokens"], message: "A workload with requests needs a nonzero token estimate." });
});

export function createWorkloadsSchema(findModel: (id: string) => {
  availability: Model["availability"];
  provider: Model["provider"];
  capabilities: Pick<Model["capabilities"], "context" | "contextKind" | "maxInput" | "maxOutput">;
} | undefined) {
  const item = workloadSchema.superRefine((workload, ctx) => {
    const model = findModel(workload.modelId);
    if (!model || model.availability !== "active" || model.provider !== workload.providerId) {
      ctx.addIssue({ code: "custom", path: ["modelId"], message: "Choose an available model for this provider." });
      return;
    }
    const { context, contextKind, maxInput, maxOutput } = model.capabilities;
    const { averageInputTokens: input, averageOutputTokens: output } = workload;
    if ((maxInput !== null && input > maxInput) || (contextKind === "combined" && context !== null && input + output > context))
      ctx.addIssue({ code: "custom", path: ["averageInputTokens"], message: "Average token counts exceed this model's input or combined context limit." });
    if (maxOutput !== null && output > maxOutput)
      ctx.addIssue({ code: "custom", path: ["averageOutputTokens"], message: "Average output exceeds this model's output limit." });
  });

  return z.array(item).min(1).max(workloadLimits.lines).superRefine((workloads, ctx) => {
    if (!workloads.some(({ monthlyRequests }) => monthlyRequests > 0))
      ctx.addIssue({ code: "custom", message: "Enter a positive monthly request count for at least one workload." });
    if (new Set(workloads.map(({ id }) => id)).size !== workloads.length)
      ctx.addIssue({ code: "custom", message: "Workload IDs must be unique." });
  });
}

export type Workload = z.infer<typeof workloadSchema>;
