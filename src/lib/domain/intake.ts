import { z } from "zod";
import { workloadSchema, workloadLimits } from "./workload";

export const descriptionLimit = 4000;
const fields = workloadSchema.shape;
export const workloadKeys = [
  "providerId", "modelId", "monthlyRequests", "averageInputTokens", "averageOutputTokens", "task", "quality",
  "repeatedPrefixPercent", "batchEligiblePercent",
] as const;
export type WorkloadKey = typeof workloadKeys[number];

export const extractionSchema = z.strictObject({
  workloads: z.array(z.strictObject({
    providerId: fields.providerId.nullable(), modelId: fields.modelId.nullable(),
    monthlyRequests: fields.monthlyRequests.nullable(), averageInputTokens: fields.averageInputTokens.nullable(),
    averageOutputTokens: fields.averageOutputTokens.nullable(), task: fields.task.nullable(), quality: fields.quality.nullable(),
    repeatedPrefixPercent: fields.repeatedPrefixPercent.nullable(), batchEligiblePercent: fields.batchEligiblePercent.nullable(),
    unresolvedModel: z.string().trim().min(1).max(120).nullable(),
    inferences: z.array(z.strictObject({
      field: z.enum(workloadKeys), reason: z.string().trim().min(1).max(240),
    })).max(workloadKeys.length),
  })).min(1).max(8),
  warnings: z.array(z.string().trim().min(1).max(240)).max(8),
});
export type Extraction = z.infer<typeof extractionSchema>;

export const draftSchema = z.strictObject({
  id: fields.id,
  values: z.partialRecord(z.enum(workloadKeys), z.string().max(128)),
  provenance: z.partialRecord(z.enum(workloadKeys), z.enum(["provided", "inferred", "edited"])),
  extracted: z.boolean(),
  reviewed: z.boolean(),
});
export const storedDraftSchema = z.strictObject({ version: z.literal(1), drafts: z.array(draftSchema).max(workloadLimits.lines) })
  .refine(({ drafts }) => new Set(drafts.map(({ id }) => id)).size === drafts.length);
export type WorkloadDraft = z.infer<typeof draftSchema>;

export function toDraftValues({ id, values }: WorkloadDraft) {
  const numeric = (key: WorkloadKey) => /^\d+(?:\.\d+)?$/.test(values[key]?.trim() ?? "")
    ? Number(values[key]) : undefined;
  return {
    ...values, id, monthlyRequests: numeric("monthlyRequests"), averageInputTokens: numeric("averageInputTokens"),
    averageOutputTokens: numeric("averageOutputTokens"), repeatedPrefixPercent: numeric("repeatedPrefixPercent"),
    batchEligiblePercent: numeric("batchEligiblePercent"),
  };
}

export function extractionDrafts(result: Extraction, createId: () => string): WorkloadDraft[] {
  return result.workloads.map((line) => {
    const values: WorkloadDraft["values"] = {};
    const provenance: WorkloadDraft["provenance"] = {};
    for (const key of workloadKeys) {
      if (line[key] === null) continue;
      values[key] = String(line[key]);
      provenance[key] = line.inferences.some(({ field }) => field === key) ? "inferred" : "provided";
    }
    return { id: createId(), values, provenance, extracted: true, reviewed: false };
  });
}
