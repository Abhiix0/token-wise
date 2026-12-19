import type { Model } from "../catalog/types";
import type { AnalysisInput, Cohort } from "../domain/analysis-input";
import type { Workload } from "../domain/workload";
import { rowTotals } from "./baseline";
import type { CostRow } from "./baseline";
import { decimal, fraction, sum, zero } from "./decimal";
import { failure, isFailure } from "./errors";
import { cacheStorage, priceRow } from "./optimizations";
import { resolveRate } from "./pricing";
import type { RateBand } from "./pricing";

export type Route = { model: Model; percent: number };
export type Lever = "replacement" | "routing" | "cache" | "batch" | "commitment" | "grouped";
export type Style = "standard" | "cache" | "batch" | "disjoint" | "combined";

export function resolveRoutes(input: AnalysisInput, models: Map<string, Model>, eligible: ReadonlySet<string>, currentModelId: string) {
  if (!input.routing) return failure("routing-segmentation", "Supply confirmed traffic fractions and segmentation rationale.");
  const { routes } = input.routing;
  if (sum(routes.map(({ percent }) => decimal(percent))).compare(decimal(100)) !== 0
    || new Set(routes.map(({ modelId }) => modelId)).size !== routes.length)
    return failure("routing-allocation", "Use unique routing targets and fractions that sum exactly to 100%.", "invalid-input");

  if (!routes.some(({ modelId }) => modelId === currentModelId))
    return failure("routing-current", "Retain positive allocation to the current model for difficult traffic.", "invalid-input");

  const resolved: Route[] = [];
  for (const { modelId, percent } of routes) {
    const model = models.get(modelId);
    if (!model) return failure("routing-target", "A routing target does not exist in this catalog.", "invalid-input");
    if (!eligible.has(modelId))
      return failure("routing-target", `Routing target ${modelId} failed the task, quality, pricing or capability requirements.`);
    resolved.push({ model, percent });
  }
  return resolved.sort((a, b) => a.model.id < b.model.id ? -1 : 1);
}

export function evaluatePlan(workload: Workload, input: AnalysisInput, cohorts: Cohort[], exact: boolean, routes: Route[], style: Style) {
  const rows: CostRow[] = [];
  const storage: Exclude<ReturnType<typeof cacheStorage>, { status: string } | null>[] = [];
  const batch = style === "batch" || style === "disjoint" || style === "combined" ? input.batch : undefined;
  const batchShare = batch ? fraction(workload.batchEligiblePercent) : zero;
  const useCache = style === "cache" || style === "disjoint" || style === "combined";
  let cached = false;
  let assumedBands = false;

  for (const { model, percent } of routes) {
    const cache = useCache ? input.caches?.find(({ modelId }) => modelId === model.id) : undefined;
    const cachedBands: RateBand[] = [];
    const batchedCachedBands: RateBand[] = [];
    for (const cohort of cohorts) {
      if (cohort.requests === 0) continue;
      const approximateBand = !exact && model.pricing.mode === "input-banded";
      assumedBands ||= approximateBand;
      const band = resolveRate(model, cohort, exact || approximateBand);
      if (isFailure(band)) return band;
      const requests = decimal(cohort.requests).mul(fraction(percent));
      const batchRequests = requests.mul(batchShare);
      for (const [volume, isBatch] of [[requests.sub(batchRequests), false], [batchRequests, true]] as const) {
        if (volume.compare(zero) === 0) continue;
        const rowCache = !isBatch || style === "combined" ? cache : undefined;
        const result = priceRow(model, cohort, volume, band, workload, { batch: isBatch ? batch : undefined, cache: rowCache });
        if (isFailure(result)) return result;
        if (rowCache) (isBatch ? batchedCachedBands : cachedBands).push(band);
        rows.push(result);
      }
    }
    if (!cache || (!cachedBands.length && !batchedCachedBands.length)) continue;
    cached = true;
    if (cachedBands.length && batchedCachedBands.length
      && [...cachedBands, ...batchedCachedBands].some(({ cache, batch }) =>
        cache?.storagePerMillionTokenHours !== undefined || batch?.storagePerMillionTokenHours !== undefined))
      return failure("shared-cache-storage", "Shared storage across synchronous and batch traffic is unresolved.");
    const cost = cacheStorage(model, cache, cachedBands.length ? cachedBands : batchedCachedBands, !cachedBands.length);
    if (cost && isFailure(cost)) return cost;
    if (cost) storage.push(cost);
  }
  if (useCache && !cached) return failure("cache-assumptions", "Provide eligible prefix, read/write shares and lifetime for the affected model.");
  const totals = rowTotals(rows);
  const storageCost = sum(storage.map(({ cost }) => decimal(cost)));
  const applied: ("cache" | "batch")[] = [];
  if (cached) applied.push("cache");
  if (batch) applied.push("batch");
  return {
    rows, storage, monthlyCost: totals.input.add(totals.output).add(storageCost).toString(),
    applied,
    assumptions: [
      ...(cached ? ["Confirmed cache read/write shares apply only to the eligible repeated prefix in the plan's identified traffic."] : []),
      ...(batch ? ["The stated batch fraction applies uniformly within each request cohort and route. Published windows may be targets or expiration limits."] : []),
      ...(assumedBands ? ["Homogeneous approximation uses average input length for band pricing."] : []),
      ...(routes.length > 1 ? [input.routing?.rationale ?? "", "The current model retains difficult requests. Percentages apply uniformly to each request cohort. Validate the cheaper model on the easier segment."] : []),
    ],
  };
}

export function commitmentScenario(baseline: string, providerOptimized: string, eligiblePercent: number) {
  const remaining = decimal(providerOptimized);
  const eligibleRemaining = remaining.mul(fraction(eligiblePercent));
  const discount = eligibleRemaining.mul(fraction(20));
  const afterDiscount = remaining.sub(discount);
  return {
    baseline, providerOptimized, providerSavings: decimal(baseline).sub(remaining).toString(),
    eligibleRemaining: eligibleRemaining.toString(), discount: discount.toString(),
    afterDiscount: afterDiscount.toString(), combinedSavings: decimal(baseline).sub(afterDiscount).toString(),
  };
}
