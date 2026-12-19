import type { Model } from "../catalog/types";
import type { AnalysisInput, Cohort } from "../domain/analysis-input";
import type { Workload } from "../domain/workload";
import { decimal, sum } from "./decimal";
import { failure } from "./errors";

export type RateBand = Exclude<Model["pricing"], { mode: "unknown" }>["bands"][number];

export function resolveTraffic(workload: Workload, input: AnalysisInput) {
  const traffic = input.traffic;
  if (!traffic || traffic.kind === "homogeneous") {
    return {
      exact: traffic?.kind === "homogeneous",
      cohorts: [{
        requests: workload.monthlyRequests, inputTokens: workload.averageInputTokens,
        outputTokens: workload.averageOutputTokens, period: traffic?.period,
      }],
    };
  }

  const { cohorts } = traffic;
  const requests = decimal(workload.monthlyRequests);
  const matches = (key: "inputTokens" | "outputTokens", average: number) =>
    sum(cohorts.map((row) => decimal(row.requests).mul(decimal(row[key])))).compare(requests.mul(decimal(average))) === 0;
  if (sum(cohorts.map((row) => decimal(row.requests))).compare(requests) !== 0
    || !matches("inputTokens", workload.averageInputTokens) || !matches("outputTokens", workload.averageOutputTokens)) {
    return failure("traffic-totals", "Cohort requests and input/output token totals must match the workload.", "invalid-input");
  }
  return { exact: true, cohorts };
}

export function resolveRate(model: Model, cohort: Cohort, exactSizes: boolean) {
  if (model.pricing.mode === "unknown")
    return failure("unknown-price", "No verified standard price is available for this model.", "unsupported-pricing");
  if (model.pricing.mode === "input-banded" && !exactSizes)
    return failure("request-size", "Provide exact request-size cohorts or confirm that requests are homogeneous.");
  if (model.pricing.mode === "scheduled" && !cohort.period)
    return failure("traffic-schedule", "Assign the requests to documented peak and off-peak periods.");
  const band = model.pricing.bands.find(({ condition }) => {
    switch (condition.kind) {
      case "all": return true;
      case "schedule": return condition.period === cohort.period;
      case "input-at-most": return cohort.inputTokens <= condition.tokens;
      case "input-over": return cohort.inputTokens > condition.tokens;
    }
  });
  return band ?? failure("no-rate-band", "The catalog has no rate for this request.", "unsupported-pricing");
}

export function exceedsLimits(model: Model, cohort: Cohort): boolean {
  const { context, maxInput, maxOutput, contextKind } = model.capabilities;
  return (maxInput !== null && cohort.inputTokens > maxInput)
    || (maxOutput !== null && cohort.outputTokens > maxOutput)
    || (contextKind === "combined" && context !== null && cohort.inputTokens + cohort.outputTokens > context);
}

export function checkBillableOutput(model: Model, input: AnalysisInput) {
  if (model.capabilities.reasoningBilling !== "not-applicable" && input.outputTokensIncludeReasoning !== true)
    return failure("billable-output", "Confirm that the output estimates include all billed tokens, including hidden reasoning where applicable.");
}
