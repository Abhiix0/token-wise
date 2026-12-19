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
import { decimal, sum } from "./decimal";
import { compareCandidates, stableCompare } from "./eligibility";
import { failure, isFailure } from "./errors";
import type { Failure } from "./errors";
import { checkBillableOutput, resolveTraffic } from "./pricing";
import { aggregate, assertAllocations, assertReconciled, distinct, reconcileCommercial, waterfallStep } from "./reconciliation";
import { commitmentScenario, evaluatePlan, resolveRoutes } from "./scenarios";
import type { Lever, Route, Style } from "./scenarios";

const workloadsSchema = z.array(workloadSchema).min(1).max(workloadLimits.lines);
const optionsSchema = z.record(z.string().min(1).max(128), analysisInputSchema);
const assumptions = [
  "All monetary values are USD. Costs use stated billed text-token volumes and verified catalog rates.",
  "Annualization assumes twelve identical months. Excluded tool, contract, regional and non-token charges may affect invoices.",
];

function unresolved(workloadId: string, problem: Failure, input: AnalysisInput): WorkloadResult {
  return {
    workloadId, status: problem.status, savingsStatus: problem.status,
    estimationMode: Object.keys(input).length ? "refined" : "quick", meterline: null, scheduleEstimates: [], baseline: null, selected: null, scenarios: [],
    alternatives: [], decisions: [], opportunities: [], rejected: [], waterfall: [], problems: [problem], assumptions: [],
  };
}

function analyzeOne(workload: Workload, input: AnalysisInput, models: Map<string, Model>): WorkloadResult {
  const model = models.get(workload.modelId);
  if (!model || model.provider !== workload.providerId)
    return unresolved(workload.id, failure("provider-model", "Choose a model belonging to the workload provider.", "invalid-input"), input);
  if (model.pricing.mode === "unknown")
    return unresolved(workload.id, failure("unknown-price", "The model has no verified token prices.", "unsupported-pricing"), input);
  if (model.availability !== "active")
    return unresolved(workload.id, failure("model-unavailable", "The model is unavailable in this snapshot.", "unsupported-pricing"), input);

  const traffic = resolveTraffic(workload, input);
  if (isFailure(traffic)) return unresolved(workload.id, traffic, input);
  const { cohorts, exact } = traffic;
  const priced = standardQuote(model, cohorts, exact, input);
  const quote = isFailure(priced) ? null : priced;
  const scheduleEstimates: WorkloadResult["scheduleEstimates"] = [];
  if (isFailure(priced)) {
    if (priced.code === "traffic-schedule") {
      for (const period of ["peak", "off-peak"] as const) {
        const scenario = standardQuote(model, cohorts.map((cohort) => ({ ...cohort, period: cohort.period ?? period })), exact, input);
        if (!isFailure(scenario)) scheduleEstimates.push({
          period, monthlyCost: scenario.monthly.toString(),
          assumptions: ["Assigns every unallocated request to the indicated period.", ...scenario.assumptions],
        });
      }
    }
    if (priced.status !== "insufficient-information" || input.current?.kind !== "observed")
      return { ...unresolved(workload.id, priced, input), scheduleEstimates };
  }
  const baseline = baselineBreakdown(workload, model, input, quote);
  const baselineProvisional = baseline.basis === "assumed-standard" || (baseline.basis !== "observed" && Boolean(quote?.assumptions.length));
  const initial: Scenario = {
    id: "current", modelIds: [model.id], rows: baseline.rows, storage: [], provisional: baselineProvisional, levers: [],
    monthlyCost: baseline.monthlyCost, monthlySavings: "0", assumptions: baseline.assumptions, sourceIds: baseline.sourceIds,
  };
  if (!workload.monthlyRequests && baseline.monthlyCost !== "0")
    return unresolved(workload.id, failure("idle-cost", "A zero-request workload cannot carry nonzero token spend.", "invalid-input"), input);
  const result: WorkloadResult = {
    workloadId: workload.id, status: baselineProvisional ? "conditional" : "complete",
    savingsStatus: baselineProvisional ? "conditional" : "zero-evaluated",
    estimationMode: Object.keys(input).length ? "refined" : "quick", meterline: null, scheduleEstimates, baseline, selected: initial, scenarios: [initial],
    alternatives: [], decisions: [], opportunities: [], rejected: [], waterfall: [], problems: [],
    assumptions: exact ? ["Request-size cohorts are caller-confirmed."] : ["Token counts are averages and do not establish per-request fit."],
  };

  if (input.caches?.some(({ hitPercent, writePercent }) =>
    decimal(hitPercent).add(decimal(writePercent)).compare(decimal(100)) > 0)) {
    const reason = failure("cache-allocation", "Cache read and write shares must sum to at most 100%.", "invalid-input");
    return { ...result, status: "invalid-input", savingsStatus: "invalid-input", selected: null,
      rejected: [{ lever: "cache", reason }], problems: [reason] };
  }

  const { eligible, cheaper, alternatives, decisions } = compareCandidates([...models.values()], model, workload, input, cohorts, exact, baseline.monthlyCost);
  result.decisions = decisions;
  const existing = input.current?.kind === "observed" ? input.current.optimizations : [];
  const opportunity = (lever: Lever, reason: Failure) => {
    const entries = reason.status !== "insufficient-information" || ["already-used", "no-net-savings", "no-cheaper-eligible", "batch-window"].includes(reason.code)
      ? result.rejected : result.opportunities;
    if (!entries.some((entry) => entry.lever === lever && entry.reason.code === reason.code))
      entries.push({ lever, reason });
  };
  if (baseline.basis === "assumed-standard")
    opportunity("grouped", failure("current-utilization", "Savings use standard list prices. Confirm current utilization or supply comparable observed spend to estimate incremental savings."));
  if (isFailure(priced)) opportunity("grouped", priced);
  result.alternatives = alternatives.map((alternative) => baselineProvisional ? {
    ...alternative, provisional: true, assumptions: [...alternative.assumptions, ...baseline.assumptions],
  } : alternative);
  if (!alternatives.length) opportunity("replacement", failure("no-cheaper-eligible", "No verified lower-cost eligible standard alternative was found."));

  const byModel = new Map<string, Route[]>([[model.id, [{ model, percent: 100 }]]]);
  for (const candidate of eligible) byModel.set(candidate.model.id, [{ model: candidate.model, percent: 100 }]);
  if (existing.includes("routing")) {
    opportunity("routing", failure("already-used", "Existing routing is included in measured spend."));
  } else if (input.routing || cheaper.length) {
    const currentSupportsRequired = (input.requiredCapabilities ?? []).every((capability) => model.capabilities[capability] === true);
    const routeEligible = new Set(quote && currentSupportsRequired ? [model.id] : []);
    for (const candidate of eligible)
      if (quote && candidate.quote.monthly.compare(quote.monthly) < 0) routeEligible.add(candidate.model.id);
    const routes = resolveRoutes(input, models, routeEligible, model.id);
    if (isFailure(routes)) opportunity("routing", routes);
    else byModel.set("routing", routes);
  }

  const canCache = workload.repeatedPrefixPercent > 0 && !existing.includes("cache") && Boolean(input.caches?.length);
  const planInput = { ...input, batch: input.batch ?? { maxDelayHours: 24 } };
  const canBatch = workload.batchEligiblePercent > 0 && !existing.includes("batch");
  if (workload.repeatedPrefixPercent > 0 && !canCache) {
    const supported = [...byModel.values()].flat().some(({ model }) =>
      model.caching.status === "supported" && model.caching.writeBilling !== "unknown" &&
      model.caching.ratePrecision !== "display-rounded");
    opportunity("cache", existing.includes("cache") ? failure("already-used", "Existing cache use is included in measured spend.")
      : supported ? failure("cache-assumptions", "Provide a confirmed cache profile for the applicable model.")
      : failure("cache-unavailable", "Applicable cache mechanics or billed rates are unverified.", "unsupported-pricing"));
  }
  if (workload.batchEligiblePercent > 0 && !canBatch)
    opportunity("batch", failure("already-used", "Existing batch use is included in measured spend."));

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

  for (const [key, routes] of workload.monthlyRequests && baseline.monthlyCost !== "0" ? byModel : []) {
    const firstLever: Lever | null = key === model.id ? null : key === "routing" ? "routing" : "replacement";
    const quotes = new Map<Style, Exclude<ReturnType<typeof evaluatePlan>, Failure>>();
    for (const style of styles) {
      if (style === "standard" && !firstLever) continue;
      const plan = evaluatePlan(workload, planInput, cohorts, exact, routes, style);
      if (isFailure(plan)) {
        opportunity(style === "cache" || style === "combined" || style === "disjoint" ? "cache" : style === "batch" ? "batch" : firstLever!, plan);
      } else {
        quotes.set(style, plan);
      }
    }

    const standard = quotes.get("standard")?.monthlyCost ?? quote?.monthly.toString() ?? baseline.monthlyCost;
    const provisionalFit = !exact && (key !== model.id || model.pricing.mode === "input-banded");
    const reasoning = routes.some(({ model: target }) => Boolean(checkBillableOutput(target, input)));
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
        levers, rows: plan.rows, storage: plan.storage,
        provisional: baselineProvisional || provisionalFit || reasoning || (!exact && (plan.applied.includes("cache") || plan.applied.includes("batch"))) ||
          (key === "routing" && input.routing?.basis === "hypothetical"), monthlyCost: plan.monthlyCost,
        assumptions: [...plan.assumptions,
          ...(firstLever ? ["Candidate prices transfer the supplied token counts across models. Evaluate output quality and tokenizer differences before migration."] : []),
          ...(!exact && firstLever ? ["Average request sizes provide provisional fit only."] : []),
          ...(!exact && plan.applied.includes("cache") ? ["Cache eligibility is estimated using average request sizes."] : []),
          ...(baseline.basis === "observed" ? ["The projected plan uses catalog rates and only the listed optimizations. Existing commercial terms are not assumed to transfer."] : []),
          ...(reasoning ? ["Only supplied output tokens were priced. Unreported reasoning charges may change cost and fit."] : []),
          ...(key === "routing" && input.routing?.basis === "hypothetical" ? ["The routing split is hypothetical."] : []),
        ],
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

  result.scenarios.sort((a, b) => decimal(a.monthlyCost).compare(decimal(b.monthlyCost))
    || a.levers.length - b.levers.length || stableCompare(a.id, b.id));
  const selected = result.scenarios[0];
  result.selected = selected;
  result.waterfall = scenarioSteps.get(selected.id) ?? [];
  if (selected.provisional) result.status = "conditional";
  if (selected.monthlySavings !== "0") {
    result.savingsStatus = selected.provisional ? "conditional" : "positive";
  } else if (baseline.monthlyCost !== "0") {
    const missingCandidateData = decisions.some(({ reason }) =>
      ["quality-unknown", "limits-unverified", "traffic-schedule", "capability-unverified"].includes(reason?.code ?? ""));
    if (result.opportunities.length || missingCandidateData) result.savingsStatus = "insufficient-information";
    else if (result.rejected.some(({ reason }) => reason.status === "unsupported-pricing") &&
      !result.rejected.some(({ reason }) => reason.code === "no-net-savings")) result.savingsStatus = "unsupported-pricing";
  }
  if (alternatives.length < 3) result.assumptions.push("Fewer than three lower-priced models met the evidence, capability and pricing checks. See candidate decisions.");
  const commitment = input.commitment;
  if (commitment && !existing.includes("commitment")) {
    const percent = "eligiblePercentOfRemainingSpend" in commitment
      ? commitment.eligiblePercentOfRemainingSpend : commitment.eligiblePercentOfStandardSpend;
    result.meterline = reconcileCommercial(commitmentScenario(baseline.monthlyCost, selected.monthlyCost, percent));
  } else if (commitment) {
    opportunity("commitment", failure("already-used", "Existing committed discounts are included in measured spend."));
  }
  return result;
}

export function analyzeWorkloads(rawWorkloads: unknown, snapshot: Catalog, rawOptions: unknown = {}): AnalysisResult {
  const base = { schemaVersion: "2" as const, currency: "USD" as const, assumptions, waterfall: [], totals: null, meterline: null, partialTotals: null,
    workloads: [], sourceIds: [], qualitySourceIds: [], warnings: [] };
  const invalid = (catalogVersion: string | null, problem: Failure) =>
    analysisResultSchema.parse({ ...base, catalogVersion, status: problem.status, savingsStatus: problem.status, problems: [problem] });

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
  if (!parsed.data.some(({ monthlyRequests }) => monthlyRequests > 0))
    return invalid(version, failure("workload-volume", "Enter a positive monthly request count for at least one workload.", "invalid-input"));
  if (ids.size !== parsed.data.length)
    return invalid(version, failure("workload-volume", "Workload IDs must be unique.", "invalid-input"));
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
  const status = aggregated ? (workloads.some((line) => line.status === "conditional") ? "conditional" : "complete") : problems.some(({ status }) => status === "invalid-input") ? "invalid-input"
    : problems.some(({ status }) => status === "unsupported-pricing") ? "unsupported-pricing"
    : problems.length ? "insufficient-information" : "conditional";

  const savingsStatus = !aggregated ? status
    : aggregated.totals.monthlySavings !== "0" ? (status === "conditional" ? "conditional" : "positive")
    : workloads.some((line) => line.savingsStatus === "insufficient-information") ? "insufficient-information"
    : workloads.some((line) => line.savingsStatus === "unsupported-pricing") ? "unsupported-pricing"
    : status === "conditional" ? "conditional" : "zero-evaluated";
  const pricedLines = workloads.filter(({ baseline, selected }) => baseline && selected);
  const partial = !aggregated && pricedLines.length ? aggregate(pricedLines) : null;
  const commercialLines = workloads.flatMap(({ meterline }) => meterline ? [meterline.monthly] : []);
  let meterline: WorkloadResult["meterline"] = null;
  if (aggregated && commercialLines.length) {
    const { baselineMonthly, optimizedMonthly, providerMonthlySavings } = aggregated.totals;
    const eligible = sum(commercialLines.map(({ eligibleRemaining }) => decimal(eligibleRemaining)));
    const discount = sum(commercialLines.map((line) => decimal(line.discount)));
    meterline = reconcileCommercial({
      baseline: baselineMonthly, providerOptimized: optimizedMonthly, providerSavings: providerMonthlySavings,
      eligibleRemaining: eligible.toString(), discount: discount.toString(),
      afterDiscount: decimal(optimizedMonthly).sub(discount).toString(),
      combinedSavings: decimal(providerMonthlySavings).add(discount).toString(),
    });
  }

  return analysisResultSchema.parse({
    ...base, ...aggregated, catalogVersion: version, workloads, status, savingsStatus, problems, meterline,
    partialTotals: partial ? { totals: partial.totals, workloadCount: pricedLines.length,
      conditional: pricedLines.some((line) => line.status === "conditional") } : null,
    warnings: !aggregated ? ["Aggregate totals are unavailable until every workload can be priced."]
      : status === "conditional" ? ["Aggregate totals include provisional estimates. Review workload assumptions before using them."] : [],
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
