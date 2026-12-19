import { z } from "zod";

const amount = z.string().regex(/^(0|[1-9]\d*)(\.\d+)?$/);
const note = z.string();
const notes = z.array(note);
const status = z.enum(["complete", "conditional", "insufficient-information", "unsupported-pricing", "invalid-input"]);
const lever = z.enum(["replacement", "routing", "cache", "batch", "commitment", "grouped"]);
const failure = z.strictObject({ status: z.enum(["insufficient-information", "unsupported-pricing", "invalid-input"]), code: note, message: note });
const issue = z.strictObject({ lever, reason: failure });
const condition = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("all") }),
  z.strictObject({ kind: z.enum(["input-at-most", "input-over"]), tokens: z.number().int().positive() }),
  z.strictObject({ kind: z.literal("schedule"), period: z.enum(["peak", "off-peak"]) }),
]);

const costRow = z.strictObject({
  modelId: note, providerId: note, period: z.enum(["peak", "off-peak"]).optional(),
  mode: z.enum(["standard", "batch"]), condition,
  requests: amount, inputTokens: amount, outputTokens: amount,
  uncachedTokens: amount, cacheReadTokens: amount, cacheWriteTokens: amount, cacheEligibleTokens: amount,
  inputRate: amount, outputRate: amount, cacheReadRate: amount.optional(), cacheWriteRate: amount.optional(),
  cacheTtlMinutes: z.number().int().positive().optional(), inputCost: amount, outputCost: amount, sourceIds: notes,
});

const ratio = z.strictObject({ numerator: amount, denominator: amount.refine((value) => /[1-9]/.test(value)) });
const step = z.strictObject({ lever, before: amount, after: amount, savings: amount });
const scenario = z.strictObject({
  id: note, monthlyCost: amount, monthlySavings: amount, modelIds: notes, levers: z.array(lever),
  rows: z.array(costRow), storage: z.array(z.strictObject({ modelId: note, tokenHours: amount, rate: amount, cost: amount })),
  commitment: z.strictObject({ eligibleSpend: amount, discount: amount }).nullable(),
  assumptions: notes, sourceIds: notes,
});

const baseline = z.strictObject({
  workloadId: note, modelId: note, providerId: note, catalogVersion: note, inputTokens: amount, outputTokens: amount,
  basis: z.enum(["observed", "standard", "assumed-standard"]),
  monthlyCost: amount, annualCost: amount, inputCost: amount.nullable(), outputCost: amount.nullable(),
  rows: z.array(costRow), sourceIds: notes, assumptions: notes, limitations: notes,
});

const alternative = z.strictObject({
  modelId: note, baselineModelId: note, monthlyCost: amount, monthlySavings: amount, reduction: ratio,
  quality: z.strictObject({
    tier: z.enum(["frontier", "capable", "economical"]), rationale: note, sources: notes,
    evidence: z.enum(["published-evaluation", "documented-use-case"]), limitations: note,
  }),
  capabilityDifferences: z.array(z.strictObject({
    capability: z.enum(["vision", "tools", "structuredOutput"]), current: z.boolean().nullable(), candidate: z.boolean().nullable(),
  })),
  pricingSourceIds: notes, assumptions: notes, migration: note, limitations: notes,
});

const workloadResult = z.strictObject({
  workloadId: note, status, baseline: baseline.nullable(),
  selected: scenario.nullable(), scenarios: z.array(scenario), alternatives: z.array(alternative),
  decisions: z.array(z.strictObject({ modelId: note, eligible: z.boolean(), reason: failure.nullable() })),
  opportunities: z.array(issue), rejected: z.array(issue),
  waterfall: z.array(step), problems: z.array(failure), assumptions: notes,
});

export const analysisResultSchema = z.strictObject({
  schemaVersion: z.literal("1"), catalogVersion: note.nullable(), currency: z.literal("USD"), status,
  workloads: z.array(workloadResult),
  totals: z.strictObject({
    baselineMonthly: amount, optimizedMonthly: amount, monthlySavings: amount, annualSavings: amount,
    reduction: ratio.nullable(), providerMonthlySavings: amount, hypotheticalMeterlineMonthlySavings: amount,
  }).nullable(),
  waterfall: z.array(step), problems: z.array(failure), assumptions: notes, warnings: notes, sourceIds: notes, qualitySourceIds: notes,
});

export type AnalysisResult = z.infer<typeof analysisResultSchema>;
export type WorkloadResult = AnalysisResult["workloads"][number];
export type Scenario = NonNullable<WorkloadResult["selected"]>;
export type WaterfallStep = AnalysisResult["waterfall"][number];
