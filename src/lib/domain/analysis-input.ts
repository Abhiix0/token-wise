import { z } from "zod";
import { decimalPriceSchema } from "../catalog/schema";
import { workloadLimits } from "./workload";

const pct = z.number().min(0).max(100);
const count = z.number().int().nonnegative().max(workloadLimits.tokens);
const modelId = z.string().min(1).max(128);
const explanation = z.string().trim().min(1).max(500);

const cohortSchema = z.strictObject({
  requests: z.number().int().positive().max(workloadLimits.requests),
  inputTokens: count,
  outputTokens: count,
  period: z.enum(["peak", "off-peak"]).optional(),
});

const cacheSchema = z.strictObject({
  modelId,
  prefixTokens: count.positive(),
  hitPercent: pct,
  writePercent: pct,
  ttlMinutes: z.number().int().positive().max(10_080),
  confirmedPrefixAndRetention: z.literal(true),
  storageTokenHours: decimalPriceSchema.max(48).optional(),
});

export const analysisInputSchema = z.strictObject({
  traffic: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("homogeneous"), period: cohortSchema.shape.period }),
    z.strictObject({ kind: z.literal("distribution"), cohorts: z.array(cohortSchema).min(1).max(64) }),
  ]).optional(),
  outputTokensIncludeReasoning: z.boolean().optional(),
  requiredCapabilities: z.array(z.enum(["vision", "tools", "structuredOutput"])).max(3).optional(),
  current: z.discriminatedUnion("kind", [
    z.strictObject({ kind: z.literal("unknown") }),
    z.strictObject({ kind: z.literal("standard") }),
    z.strictObject({
      kind: z.literal("observed"), monthlyUsd: decimalPriceSchema.max(48),
      optimizations: z.array(z.enum(["cache", "batch", "routing", "commitment"])).max(4),
      evidence: explanation,
    }),
  ]).optional(),
  caches: z.array(cacheSchema).max(24).optional(),
  batch: z.strictObject({ maxDelayHours: z.number().int().positive().max(168) }).optional(),
  routing: z.strictObject({
    rationale: explanation,
    basis: z.enum(["confirmed", "hypothetical"]).optional(),
    routes: z.array(z.strictObject({ modelId, percent: pct.positive() })).min(2).max(8),
  }).optional(),
  commitment: z.union([
    z.strictObject({ eligiblePercentOfRemainingSpend: pct }),
    z.strictObject({ eligiblePercentOfStandardSpend: pct }),
  ]).optional(),
});

export type AnalysisInput = z.infer<typeof analysisInputSchema>;
export type Cohort = z.infer<typeof cohortSchema>;
export type CacheInput = z.infer<typeof cacheSchema>;
