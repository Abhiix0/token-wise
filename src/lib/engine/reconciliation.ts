import type { Scenario, WaterfallStep, WorkloadResult } from "../domain/analysis";
import { decimal, sum, zero } from "./decimal";
import type { Lever } from "./scenarios";

export const distinct = (values: string[]) => [...new Set(values)].sort();

export function waterfallStep(lever: Lever, before: string, after: string): WaterfallStep {
  return { lever, before, after, savings: decimal(before).sub(decimal(after)).toString() };
}

export function assertReconciled(baseline: string, scenario: Scenario, steps: WaterfallStep[]) {
  const delta = decimal(baseline).sub(decimal(scenario.monthlyCost));
  let cursor = baseline;
  for (const step of steps) {
    if (step.before !== cursor || decimal(step.savings).compare(zero) < 0)
      throw new Error("Nonmonotonic or disconnected waterfall.");
    cursor = step.after;
  }
  if (decimal(cursor).compare(decimal(scenario.monthlyCost)) !== 0
    || delta.compare(sum(steps.map(({ savings }) => decimal(savings)))) !== 0
    || delta.compare(decimal(scenario.monthlySavings)) !== 0)
    throw new Error("Scenario savings failed reconciliation.");
}

export function assertAllocations(benchmark: { requests: string; input: string; output: string }, scenario: Scenario) {
  const { rows } = scenario;
  const columns = [
    ["requests", benchmark.requests], ["inputTokens", benchmark.input], ["outputTokens", benchmark.output],
  ] as const;
  for (const [key, expected] of columns) {
    if (sum(rows.map((row) => decimal(row[key]))).compare(decimal(expected)) !== 0)
      throw new Error(`Scenario ${key} failed reconciliation.`);
  }
  for (const row of rows) {
    if (decimal(row.cacheReadTokens).add(decimal(row.cacheWriteTokens)).compare(decimal(row.cacheEligibleTokens)) > 0
      || decimal(row.cacheEligibleTokens).compare(decimal(row.inputTokens)) > 0)
      throw new Error("Cache allocation exceeds eligible input.");
    if (sum([row.uncachedTokens, row.cacheReadTokens, row.cacheWriteTokens].map(decimal)).compare(decimal(row.inputTokens)) !== 0)
      throw new Error("Cache token allocation failed reconciliation.");
  }
  const rowCosts = rows.flatMap((row) => [row.inputCost, row.outputCost]);
  const total = sum([...rowCosts, ...scenario.storage.map(({ cost }) => cost)].map(decimal));
  if (total.compare(decimal(scenario.monthlyCost)) !== 0)
    throw new Error("Scenario costs failed reconciliation.");
}

export function aggregate(workloads: WorkloadResult[]) {
  let baseline = zero;
  let optimized = zero;
  const byLever = new Map<Lever, ReturnType<typeof decimal>>();
  for (const result of workloads) {
    if (!result.baseline || !result.selected) return null;
    baseline = baseline.add(decimal(result.baseline.monthlyCost));
    optimized = optimized.add(decimal(result.selected.monthlyCost));
    for (const step of result.waterfall) {
      byLever.set(step.lever, (byLever.get(step.lever) ?? zero).add(decimal(step.savings)));
    }
  }
  const savings = baseline.sub(optimized);
  const waterfall: WaterfallStep[] = [];
  let cursor = baseline;
  for (const lever of ["replacement", "routing", "cache", "batch", "grouped", "commitment"] as const) {
    const delta = byLever.get(lever);
    if (!delta || delta.compare(zero) === 0) continue;
    const next = cursor.sub(delta);
    waterfall.push(waterfallStep(lever, cursor.toString(), next.toString()));
    cursor = next;
  }
  if (cursor.compare(optimized) !== 0 || savings.compare(zero) < 0)
    throw new Error("Aggregate savings failed reconciliation.");
  return {
    waterfall, totals: {
      baselineMonthly: baseline.toString(), optimizedMonthly: optimized.toString(), monthlySavings: savings.toString(),
      annualSavings: savings.mul(decimal(12)).toString(),
      reduction: baseline.compare(zero) === 0 ? null : {
        numerator: savings.mul(decimal(100)).toString(), denominator: baseline.toString(),
      },
      providerMonthlySavings: savings.toString(),
    },
  };
}

type Commercial = NonNullable<WorkloadResult["meterline"]>;

export function reconcileCommercial(monthly: Commercial["monthly"]): Commercial {
  const baseline = decimal(monthly.baseline);
  const optimized = decimal(monthly.providerOptimized);
  const eligible = decimal(monthly.eligibleRemaining);
  const discount = decimal(monthly.discount);
  if (eligible.compare(optimized) > 0 || discount.compare(eligible.mul(decimal("0.2"))) !== 0
    || baseline.sub(optimized).compare(decimal(monthly.providerSavings)) !== 0
    || optimized.sub(discount).compare(decimal(monthly.afterDiscount)) !== 0
    || baseline.sub(decimal(monthly.afterDiscount)).compare(decimal(monthly.combinedSavings)) !== 0)
    throw new Error("Hypothetical Meterline calculations failed reconciliation.");

  const annual = { ...monthly };
  for (const key of Object.keys(annual) as (keyof typeof annual)[])
    annual[key] = decimal(monthly[key]).mul(decimal(12)).toString();
  return { monthly, annual, assumptions: [
    "Meterline is fictional. The assessment assumes a 20% discount on the explicitly eligible share of remaining optimized spend.",
    "Commercial eligibility and compatibility are hypothetical. Annual values assume twelve identical months.",
  ] };
}
