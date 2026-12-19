import { z } from "zod";
import { analysisResultSchema } from "./analysis";
import { analysisInputSchema } from "./analysis-input";
import { workloadLimits, workloadSchema } from "./workload";

const analysis = analysisResultSchema.shape;
const line = analysis.workloads.element.shape;
const workload = workloadSchema.shape;
const alternative = line.alternatives.element.shape;
const selected = line.selected.unwrap().shape;
const baseline = line.baseline.unwrap().shape;
const number = selected.monthlyCost.max(96);
const id = z.string().min(1).max(128);
const sourceIds = z.array(id).max(100);
const https = z.url().max(512).refine((url) => url.startsWith("https://"));
export const publicIdSchema = z.string().regex(/^[a-f0-9]{48}$/);
export const reportIntent = z.enum(["save-report", "consultation", "price-drop"]);
export type ReportIntent = z.infer<typeof reportIntent>;

const comparison = z.strictObject({
  modelId: id, provisional: z.boolean(), monthlyCost: number, monthlySavings: number,
  rates: alternative.rates.max(64), tier: alternative.quality.shape.tier,
  pricingSourceIds: sourceIds, qualitySourceIds: sourceIds,
});
const publicLine = z.strictObject({
  id: z.string().regex(/^[1-9][0-9]*$/), modelId: id,
  task: workload.task, monthlyRequests: workload.monthlyRequests,
  averageInputTokens: workload.averageInputTokens, averageOutputTokens: workload.averageOutputTokens,
  quality: workload.quality, status: line.status, savingsStatus: line.savingsStatus,
  baseline: z.strictObject({ basis: baseline.basis, monthlyCost: number }).nullable(),
  selected: z.strictObject({
    monthlyCost: number, monthlySavings: number, modelIds: z.array(id).max(8), levers: selected.levers.max(6),
    provisional: z.boolean(), routing: z.array(z.strictObject({
      modelId: id, share: z.string().max(16).nullable(),
    })).max(8),
  }).nullable(),
  alternatives: z.array(comparison).max(3), sourceIds,
});
const versionOne = z.strictObject({
  version: z.literal(1), analysisVersion: z.literal("2"), catalogVersion: id,
  status: analysis.status, savingsStatus: analysis.savingsStatus, totals: analysis.totals,
  partial: analysis.partialTotals, waterfall: analysis.waterfall.max(8),
  meterline: analysis.meterline.unwrap().pick({ monthly: true, annual: true }).nullable(),
  workloads: z.array(publicLine).min(1).max(workloadLimits.lines),
  models: z.record(id, z.strictObject({ name: id, provider: id, checkedAt: z.iso.date() })),
  sources: z.record(id, z.strictObject({ title: z.string().min(1).max(256), url: https, checkedAt: z.iso.date() })),
});
const inputs = analysisInputSchema.shape;
const evidenceText = z.string().max(1500);
const assumptions = z.strictObject({
  repeatedPrefixPercent: workload.repeatedPrefixPercent,
  batchEligiblePercent: workload.batchEligiblePercent,
  batchDelayHours: inputs.batch.unwrap().shape.maxDelayHours.nullable(),
  reasoningIncluded: z.boolean().nullable(),
  requiredCapabilities: inputs.requiredCapabilities.unwrap(),
  cacheProfiles: inputs.caches.unwrap(),
  routingBasis: z.enum(["confirmed", "hypothetical", "unspecified"]).nullable(),
  pricingNotes: z.array(evidenceText).max(12),
  blockedLevers: z.array(line.rejected.element.pick({ lever: true }).extend({ reason: evidenceText })).max(12),
});
const evidence = z.strictObject({
  modelId: id, tier: alternative.quality.shape.tier, basis: alternative.quality.shape.evidence,
  rationale: evidenceText, limitations: evidenceText, migration: evidenceText, sourceIds,
});
export const publicReportV2Schema = versionOne.extend({
  version: z.literal(2),
  workloads: z.array(publicLine.extend({
    assumptions, selectedEvidence: z.array(evidence).max(8),
  })).min(1).max(workloadLimits.lines),
});
export const publicReportSchema = z.discriminatedUnion("version", [versionOne, publicReportV2Schema]);
export const publicReportRecord = z.strictObject({ createdAt: z.iso.datetime(), payload: publicReportSchema });
export type PublicReport = z.infer<typeof publicReportSchema>;
export type PublicReportRecord = z.infer<typeof publicReportRecord>;

export const deliveryState = z.enum(["none", "pending", "sending", "accepted", "failed", "ambiguous", "limited", "unconfigured"]);
export const reportReceipt = z.strictObject({
  publicId: publicIdSchema, url: z.url(), email: deliveryState, retryable: z.boolean(),
});
export type ReportReceipt = z.infer<typeof reportReceipt>;
