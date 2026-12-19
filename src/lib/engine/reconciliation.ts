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
    if (sum([row.uncachedTokens, row.cacheReadTokens, row.cacheWriteTokens].map(decimal)).compare(decimal(row.inputTokens)) !== 0)
      throw new Error("Cache token allocation failed reconciliation.");
  }
  const rowCosts = rows.flatMap((row) => [row.inputCost, row.outputCost]);
  const total = sum([...rowCosts, ...scenario.storage.map(({ cost }) => cost)].map(decimal))
    .sub(decimal(scenario.commitment?.discount ?? "0"));
  if (total.compare(decimal(scenario.monthlyCost)) !== 0)
    throw new Error("Scenario costs failed reconciliation.");
}

export function aggregate(workloads: WorkloadResult[]) {
  let baseline = zero;
  let optimized = zero;
  let meterline = zero;
  const byLever = new Map<Lever, ReturnType<typeof decimal>>();
  for (const result of workloads) {
    if (!result.baseline || !result.selected || result.status !== "complete") return null;
    baseline = baseline.add(decimal(result.baseline.monthlyCost));
    optimized = optimized.add(decimal(result.selected.monthlyCost));
    meterline = meterline.add(decimal(result.selected.commitment?.discount ?? "0"));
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
      providerMonthlySavings: savings.sub(meterline).toString(),
      hypotheticalMeterlineMonthlySavings: meterline.toString(),
    },
  };
}
