import { z } from "zod";
import { catalogSchema } from "../catalog/schema";
import type { Catalog, Model } from "../catalog/types";
import { analysisInputSchema } from "../domain/analysis-input";
import type { AnalysisInput } from "../domain/analysis-input";
import { analysisResultSchema } from "../domain/analysis";
import type { AnalysisResult, Scenario, WaterfallStep, WorkloadResult } from "../domain/analysis";
import { workloadLimits, workloadSchema } from "../domain/workload";
import type { Workload } from "../domain/workload";
import { baselineBreakdown, standardQuote } from "./baseline";
import { decimal } from "./decimal";
import { compareCandidates, evaluateCandidate, stableCompare } from "./eligibility";
import { failure, isFailure } from "./errors";
import type { Failure } from "./errors";
import { resolveTraffic } from "./pricing";
import { aggregate, assertAllocations, assertReconciled, distinct, waterfallStep } from "./reconciliation";
import { commitmentScenario, evaluatePlan, resolveRoutes } from "./scenarios";
import type { Lever, Route, Style } from "./scenarios";

const workloadsSchema = z.array(workloadSchema).min(1).max(workloadLimits.lines);
const optionsSchema = z.record(z.string().min(1).max(128), analysisInputSchema);
const assumptions = [
  "All monetary values are USD. Costs use stated billed text-token volumes and verified catalog rates.",
  "Annualization assumes twelve identical months. Excluded tool, contract, regional and non-token charges may affect invoices.",
];

function unresolved(workloadId: string, problem: Failure): WorkloadResult {
  return {
    workloadId, status: problem.status, baseline: null, selected: null, scenarios: [],
    alternatives: [], decisions: [], opportunities: [], rejected: [], waterfall: [], problems: [problem], assumptions: [],
  };
}

function analyzeOne(workload: Workload, input: AnalysisInput, models: Map<string, Model>): WorkloadResult {
  const model = models.get(workload.modelId);
  if (!model || model.provider !== workload.providerId)
    return unresolved(workload.id, failure("provider-model", "Choose a model belonging to the workload provider.", "invalid-input"));
  if (model.pricing.mode === "unknown")
    return unresolved(workload.id, failure("unknown-price", "The model has no verified token prices.", "unsupported-pricing"));
  if (model.availability !== "active")
    return unresolved(workload.id, failure("model-unavailable", "The model is unavailable in this snapshot.", "unsupported-pricing"));

  const traffic = resolveTraffic(workload, input);
  if (isFailure(traffic)) return unresolved(workload.id, traffic);
  const { cohorts, exact } = traffic;
  const quote = standardQuote(model, cohorts, exact, input);
  if (isFailure(quote)) return unresolved(workload.id, quote);
  const baseline = baselineBreakdown(workload, model, input, quote);
  const initial: Scenario = {
    id: "current", modelIds: [model.id], rows: baseline.rows, storage: [], commitment: null, levers: [],
    monthlyCost: baseline.monthlyCost, monthlySavings: "0", assumptions: baseline.assumptions, sourceIds: baseline.sourceIds,
  };
  if (!workload.monthlyRequests && baseline.monthlyCost !== "0")
    return unresolved(workload.id, failure("idle-cost", "A zero-request workload cannot carry nonzero token spend.", "invalid-input"));
  const result: WorkloadResult = {
    workloadId: workload.id, status: "complete", baseline, selected: initial, scenarios: [initial],
    alternatives: [], decisions: [], opportunities: [], rejected: [], waterfall: [], problems: [],
    assumptions: exact ? ["Request-size cohorts are caller-confirmed."] : ["Token counts are averages and do not establish per-request fit."],
  };
  if (!workload.monthlyRequests) return result;

  const { eligible, alternatives, decisions } = compareCandidates([...models.values()], model, workload, input, cohorts, exact, baseline.monthlyCost);
  result.decisions = decisions;
  const existing = input.current?.kind === "observed" ? input.current.optimizations : [];
  const opportunity = (lever: Lever, reason: Failure) => {
    const entries = reason.status !== "insufficient-information" || ["already-used", "no-net-savings"].includes(reason.code)
      ? result.rejected : result.opportunities;
    if (!entries.some((entry) => entry.lever === lever && entry.reason.code === reason.code))
      entries.push({ lever, reason });
  };
  if (baseline.basis === "assumed-standard") {
    result.status = "conditional";
    result.selected = null;
    opportunity("grouped", failure("current-utilization", "Confirm standard current usage or supply comparable observed spend and existing optimizations."));
    return result;
  }
  if (baseline.monthlyCost === "0") return result;
  result.alternatives = alternatives;
  if (!alternatives.length) opportunity("replacement", failure("no-cheaper-eligible", "No verified lower-cost eligible standard alternative was found."));

  const byModel = new Map<string, Route[]>([[model.id, [{ model, percent: 100 }]]]);
  for (const candidate of eligible) byModel.set(candidate.model.id, [{ model: candidate.model, percent: 100 }]);
  if (existing.includes("routing")) {
    opportunity("routing", failure("already-used", "Existing routing is included in measured spend."));
  } else {
    const routeEligible = new Set(eligible.map((candidate) => candidate.model.id));
    if (input.routing && !isFailure(evaluateCandidate(model, workload, input, cohorts, exact))) routeEligible.add(model.id);
    const routes = resolveRoutes(input, models, routeEligible);
    if (isFailure(routes)) opportunity("routing", routes);
    else byModel.set("routing", routes);
  }

  const canCache = workload.repeatedPrefixPercent > 0 && !existing.includes("cache") && Boolean(input.caches?.length);
  const canBatch = workload.batchEligiblePercent > 0 && !existing.includes("batch") && Boolean(input.batch);
  if (workload.repeatedPrefixPercent > 0 && !canCache)
    opportunity("cache", existing.includes("cache") ? failure("already-used", "Existing cache use is included in measured spend.")
      : failure("cache-assumptions", "Provide a confirmed cache profile for the applicable model."));
  if (workload.batchEligiblePercent > 0 && !canBatch)
    opportunity("batch", existing.includes("batch") ? failure("already-used", "Existing batch use is included in measured spend.")
      : failure("batch-window", "Confirm the maximum acceptable batch delay."));

  const styles: Style[] = ["standard"];
  if (canCache) styles.push("cache");
  if (canBatch) styles.push("batch");
  if (canBatch && canCache) styles.push("disjoint", "combined");

  const baseCost = decimal(baseline.monthlyCost);
  const scenarioSteps = new Map<string, WaterfallStep[]>();
  const addScenario = (scenario: Scenario, steps: WaterfallStep[]) => {
    assertAllocations({ requests: String(workload.monthlyRequests), input: baseline.inputTokens, output: baseline.outputTokens }, scenario);
    assertReconciled(baseline.monthlyCost, scenario, steps);
    result.scenarios.push(scenario);
    scenarioSteps.set(scenario.id, steps);
  };

  for (const [key, routes] of byModel) {
    const firstLever: Lever | null = key === model.id ? null : key === "routing" ? "routing" : "replacement";
    const quotes = new Map<Style, Exclude<ReturnType<typeof evaluatePlan>, Failure>>();
    for (const style of styles) {
      if (style === "standard" && !firstLever) continue;
      if (style !== "standard" && !exact) {
        opportunity(style === "cache" ? "cache" : "batch", failure("request-shape", "Confirm request sizes before allocating traffic to cache or batch."));
        continue;
      }
      const plan = evaluatePlan(workload, input, cohorts, exact, routes, style);
      if (isFailure(plan)) {
        opportunity(style === "cache" || style === "combined" || style === "disjoint" ? "cache" : style === "batch" ? "batch" : firstLever!, plan);
      } else {
        quotes.set(style, plan);
      }
    }

    const standard = quotes.get("standard")?.monthlyCost ?? quote.monthly.toString();
    for (const [style, plan] of quotes) {
      const cost = decimal(plan.monthlyCost);
      const levers: Lever[] = [...(firstLever ? [firstLever] : []), ...plan.applied];
      if (cost.compare(baseCost) >= 0) {
        for (const lever of levers) opportunity(lever, failure("no-net-savings", "An evaluated scenario did not reduce current spend."));
        continue;
      }
      const withoutCache = style === "cache" ? standard : quotes.get("batch")?.monthlyCost;
      if (plan.applied.includes("cache") && withoutCache && cost.compare(decimal(withoutCache)) >= 0) {
        opportunity("cache", failure("no-net-savings", "Cache charges did not reduce spend against the same non-cache plan."));
        continue;
      }
      const scenario: Scenario = {
        id: `${key}:${style}`, monthlySavings: baseCost.sub(cost).toString(), modelIds: routes.map(({ model }) => model.id),
        levers, rows: plan.rows, storage: plan.storage, commitment: null, monthlyCost: plan.monthlyCost,
        assumptions: [...plan.assumptions, "Candidate prices assume the supplied billed token counts transfer across model changes."],
        sourceIds: distinct(plan.rows.flatMap(({ sourceIds }) => sourceIds)),
      };

      const path: { lever: Lever; amount: string }[] = [];
      if (firstLever) path.push({ lever: firstLever, amount: standard });
      if (style === "cache" || style === "batch") path.push({ lever: style, amount: scenario.monthlyCost });
      if (style === "disjoint" || style === "combined") {
        const cached = quotes.get("cache");
        if (cached) path.push({ lever: "cache", amount: cached.monthlyCost });
        path.push({ lever: "batch", amount: scenario.monthlyCost });
      }
      let cursor = baseline.monthlyCost;
      const steps = path.map(({ lever, amount }) => {
        const step = waterfallStep(lever, cursor, amount);
        cursor = amount;
        return step;
      });
      const grouped = baseline.basis === "observed" || (levers.length > steps.length)
        || steps.some(({ after, before }) => decimal(after).compare(decimal(before)) > 0);
      addScenario(scenario, grouped ? [waterfallStep("grouped", baseline.monthlyCost, scenario.monthlyCost)] : steps);
    }
  }

  if (input.commitment && baseline.basis === "standard") {
    const commercial = commitmentScenario(baseline.monthlyCost, input.commitment.eligiblePercentOfStandardSpend);
    addScenario({
      ...initial, id: "meterline", levers: ["commitment"], monthlyCost: commercial.monthlyCost, monthlySavings: commercial.discount,
      commitment: { eligibleSpend: commercial.eligibleSpend, discount: commercial.discount }, assumptions: commercial.assumptions,
    }, [waterfallStep("commitment", baseline.monthlyCost, commercial.monthlyCost)]);
  } else {
    opportunity("commitment", failure(existing.includes("commitment") ? "already-used" : "commercial-eligibility",
      existing.includes("commitment") ? "Existing committed discounts are included in measured spend."
        : "Confirm a standard list-price baseline and specify the share eligible for the hypothetical offer."));
  }

  result.scenarios.sort((a, b) => decimal(a.monthlyCost).compare(decimal(b.monthlyCost))
    || a.levers.length - b.levers.length || stableCompare(a.id, b.id));
  result.selected = result.scenarios[0];
  result.waterfall = scenarioSteps.get(result.selected.id) ?? [];
  return result;
}

export function analyzeWorkloads(rawWorkloads: unknown, snapshot: Catalog, rawOptions: unknown = {}): AnalysisResult {
  const base = { schemaVersion: "1" as const, currency: "USD" as const, assumptions, waterfall: [], totals: null,
    workloads: [], sourceIds: [], qualitySourceIds: [], warnings: [] };
  const invalid = (catalogVersion: string | null, problem: Failure) =>
    analysisResultSchema.parse({ ...base, catalogVersion, status: problem.status, problems: [problem] });

  if (!snapshot || !Array.isArray(snapshot.models) || snapshot.models.length === 0 || snapshot.models.length > 100
    || !Array.isArray(snapshot.sources) || snapshot.sources.length > 1000)
    return invalid(null, failure("catalog-bounds", "The catalog snapshot is missing or exceeds engine bounds.", "invalid-input"));
  const catalog = catalogSchema.safeParse(snapshot);
  if (!catalog.success) return invalid(null, failure("catalog-invalid", "The catalog snapshot failed validation.", "invalid-input"));
  const { version, models } = catalog.data;
  if (!Array.isArray(rawWorkloads) || rawWorkloads.length > workloadLimits.lines)
    return invalid(version, failure("workload-count", "Supply between 1 and 20 workloads.", "invalid-input"));
  const parsed = workloadsSchema.safeParse(rawWorkloads);
  if (!parsed.success)
    return invalid(version, failure("workload-invalid", parsed.error.issues[0]?.message ?? "Invalid workload.", "invalid-input"));
  const ids = new Set(parsed.data.map(({ id }) => id));
  if (ids.size !== parsed.data.length || !parsed.data.some(({ monthlyRequests }) => monthlyRequests > 0))
    return invalid(version, failure("workload-volume", "Workload IDs must be unique and at least one workload must have requests.", "invalid-input"));
  if (!rawOptions || typeof rawOptions !== "object" || Array.isArray(rawOptions)
    || Object.keys(rawOptions).length > workloadLimits.lines)
    return invalid(version, failure("options-bounds", "Supply analysis options by workload ID.", "invalid-input"));
  const options = optionsSchema.safeParse(rawOptions);
  if (!options.success || Object.keys(options.data).some((id) => !ids.has(id)))
    return invalid(version, failure("options-invalid", "Review the workload-specific analysis options.", "invalid-input"));
  for (const input of Object.values(options.data)) {
    if (input.caches && new Set(input.caches.map(({ modelId }) => modelId)).size !== input.caches.length)
      return invalid(version, failure("duplicate-cache-profile", "Provide only one cache profile per model and workload.", "invalid-input"));
  }

  const modelMap = new Map(models.map((model) => [model.id, model]));
  const workloads = [...parsed.data].sort((a, b) => stableCompare(a.id, b.id)).map((workload) =>
    analyzeOne(workload, Object.hasOwn(options.data, workload.id) ? options.data[workload.id] : {}, modelMap));
  const aggregated = aggregate(workloads);
  const problems = workloads.flatMap(({ problems }) => problems);
  const status = aggregated ? "complete" : problems.some(({ status }) => status === "invalid-input") ? "invalid-input"
    : problems.some(({ status }) => status === "unsupported-pricing") ? "unsupported-pricing"
    : problems.length ? "insufficient-information" : "conditional";

  return analysisResultSchema.parse({
    ...base, ...aggregated, catalogVersion: version, workloads, status, problems,
    warnings: aggregated ? [] : ["Aggregate totals are unavailable until every workload has confirmed comparable costs."],
    sourceIds: distinct(workloads.flatMap(({ baseline, scenarios, alternatives, workloadId }) =>
      [...(baseline?.sourceIds ?? modelMap.get(parsed.data.find(({ id }) => id === workloadId)!.modelId)?.pricing.sources ?? []),
        ...scenarios.flatMap(({ sourceIds }) => sourceIds),
        ...alternatives.flatMap(({ pricingSourceIds }) => pricingSourceIds)])),
    qualitySourceIds: distinct(workloads.flatMap(({ alternatives, scenarios, workloadId }) => {
      const task = parsed.data.find(({ id }) => id === workloadId)!.task;
      return [...alternatives.flatMap(({ quality }) => quality.sources),
        ...scenarios.filter(({ levers }) => levers.includes("routing") || levers.includes("replacement"))
          .flatMap(({ modelIds }) => modelIds.flatMap((id) => {
            const quality = modelMap.get(id)?.quality[task];
            return quality && quality.tier !== "unknown" ? quality.sources : [];
          }))];
    })),
  });
}
