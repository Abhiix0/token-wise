import type { Model } from "../catalog/types";
import type { AnalysisInput, Cohort } from "../domain/analysis-input";
import type { Workload } from "../domain/workload";
import { charge, decimal, sum } from "./decimal";
import type { Decimal } from "./decimal";
import { failure, isFailure } from "./errors";
import { checkBillableOutput, exceedsLimits, resolveRate } from "./pricing";
import type { RateBand } from "./pricing";

export function standardRow(model: Model, cohort: Cohort, requests: Decimal, band: RateBand) {
  const inputTokens = requests.mul(decimal(cohort.inputTokens));
  const outputTokens = requests.mul(decimal(cohort.outputTokens));
  return {
    modelId: model.id, providerId: model.provider, ...(cohort.period ? { period: cohort.period } : {}),
    mode: "standard" as "standard" | "batch",
    condition: band.condition, requests: requests.toString(), inputTokens: inputTokens.toString(), outputTokens: outputTokens.toString(),
    uncachedTokens: inputTokens.toString(), cacheReadTokens: "0", cacheWriteTokens: "0", cacheEligibleTokens: "0",
    inputRate: band.input, outputRate: band.output,
    inputCost: charge(inputTokens, band.input).toString(), outputCost: charge(outputTokens, band.output).toString(),
    sourceIds: model.pricing.sources,
  };
}

export type CostRow = ReturnType<typeof standardRow> & {
  cacheReadRate?: string; cacheWriteRate?: string; cacheTtlMinutes?: number;
};

export const rowTotals = (rows: CostRow[]) => ({
  input: sum(rows.map(({ inputCost }) => decimal(inputCost))),
  output: sum(rows.map(({ outputCost }) => decimal(outputCost))),
});

export function standardQuote(model: Model, cohorts: Cohort[], exact: boolean, input: AnalysisInput) {
  const billable = checkBillableOutput(model, input);
  const assumptions = billable && cohorts.some(({ requests }) => requests > 0)
    ? ["Visible-output estimate only. Unreported reasoning charges and their effect on request fit are excluded."] : [];
  const rows: CostRow[] = [];
  for (const cohort of cohorts) {
    if (!cohort.requests) continue;
    if (exceedsLimits(model, cohort)) return failure("token-limit", "The request counts exceed a published model token limit.", "invalid-input");
    const rate = resolveRate(model, cohort, exact || model.pricing.mode === "input-banded");
    if (isFailure(rate)) return rate;
    rows.push(standardRow(model, cohort, decimal(cohort.requests), rate));
  }
  if (rows.length && !exact && model.pricing.mode === "input-banded")
    assumptions.push("Homogeneous approximation: every request is priced at the band for its average input length.");
  const totals = rowTotals(rows);
  return { rows, assumptions, input: totals.input, output: totals.output, monthly: totals.input.add(totals.output) };
}

export function baselineBreakdown(workload: Workload, model: Model, input: AnalysisInput, quote: Exclude<ReturnType<typeof standardQuote>, { status: string }> | null) {
  const observed = input.current?.kind === "observed" ? input.current : null;
  const monthly = observed ? decimal(observed.monthlyUsd) : quote!.monthly;
  return {
    workloadId: workload.id, modelId: model.id, providerId: model.provider, catalogVersion: model.version,
    inputTokens: decimal(workload.monthlyRequests).mul(decimal(workload.averageInputTokens)).toString(),
    outputTokens: decimal(workload.monthlyRequests).mul(decimal(workload.averageOutputTokens)).toString(),
    basis: observed ? "observed" as const : input.current?.kind === "standard" ? "standard" as const : "assumed-standard" as const,
    monthlyCost: monthly.toString(), annualCost: monthly.mul(decimal(12)).toString(),
    inputCost: observed ? null : quote!.input.toString(), outputCost: observed ? null : quote!.output.toString(),
    rows: observed ? [] : quote!.rows, sourceIds: model.pricing.sources,
    assumptions: [
      observed ? `Caller-supplied comparable monthly token spend: ${observed.evidence}`
        : "Standard synchronous text rates before cache, batch, routing or committed discounts.",
      ...(!observed ? quote!.assumptions : []),
      "Annualization assumes twelve identical months.",
      input.outputTokensIncludeReasoning ? "Output estimates include billed reasoning tokens where applicable." : "No unreported reasoning tokens were estimated.",
    ],
    limitations: [
      ...model.caveats,
      ...(model.capabilities.maxOutput === null ? ["The model's independent maximum output limit is unverified."] : []),
    ],
  };
}
