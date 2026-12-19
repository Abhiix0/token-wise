import { z } from "zod";
import { analysisResultSchema } from "./analysis";
import { analysisInputSchema } from "./analysis-input";
import type { AnalysisInput } from "./analysis-input";
import { workloadLimits, workloadSchema } from "./workload";

export const observedEvidence = "User supplied an observed monthly token spend.";
export const routingEvidence = "User supplied a split for easier and difficult requests.";

export function withoutPrivateNotes(options: Record<string, AnalysisInput>) {
  return Object.fromEntries(Object.entries(options).map(([id, input]) => [id, {
    ...input,
    ...(input.current?.kind === "observed" ? { current: { ...input.current, evidence: observedEvidence } } : {}),
    ...(input.routing ? { routing: { ...input.routing, rationale: routingEvidence } } : {}),
  }]));
}

export const analysisResponseSchema = z.strictObject({ version: z.literal(1), analysis: analysisResultSchema });
const snapshotSchema = z.strictObject({
  version: z.literal(1), analyzedAt: z.iso.datetime(),
  reviewed: z.strictObject({
    version: z.literal(1), catalogVersion: z.string(),
    workloads: z.array(workloadSchema).min(1).max(workloadLimits.lines),
    optionsByWorkloadId: z.record(z.string().min(1).max(128), analysisInputSchema),
  }),
  analysis: analysisResultSchema,
}).superRefine(({ reviewed, analysis }, ctx) => {
  const models = new Map(reviewed.workloads.map((line) => [line.id, line]));
  const results = new Set(analysis.workloads.map(({ workloadId }) => workloadId));
  const options = Object.entries(reviewed.optionsByWorkloadId);
  if (analysis.status === "invalid-input" || analysis.catalogVersion !== reviewed.catalogVersion
      || models.size !== reviewed.workloads.length || results.size !== models.size || results.size !== analysis.workloads.length
      || analysis.workloads.some(({ workloadId, baseline }) => {
        const line = models.get(workloadId);
        return !line || (baseline && (baseline.workloadId !== line.id || baseline.modelId !== line.modelId
          || baseline.providerId !== line.providerId || baseline.catalogVersion !== reviewed.catalogVersion));
      }) || options.some(([id, input]) => !models.has(id)
        || (input.current?.kind === "observed" && input.current.evidence !== observedEvidence)
        || (input.routing && input.routing.rationale !== routingEvidence))) {
    ctx.addIssue({ code: "custom", message: "The analysis does not match the reviewed workload snapshot." });
  }
});

export type AnalysisSnapshot = z.infer<typeof snapshotSchema>;
export function createSnapshot(reviewed: AnalysisSnapshot["reviewed"], analysis: unknown, analyzedAt: string) {
  return snapshotSchema.safeParse({
    version: 1, analyzedAt, analysis,
    reviewed: { ...reviewed, optionsByWorkloadId: withoutPrivateNotes(reviewed.optionsByWorkloadId) },
  });
}

export const sessionLimit = 1_500_000;
export function parseSnapshot(raw: string, catalogVersion: string) {
  try {
    const snapshot = snapshotSchema.safeParse(JSON.parse(raw));
    return snapshot.success && snapshot.data.reviewed.catalogVersion === catalogVersion ? snapshot.data : null;
  } catch { return null; }
}
