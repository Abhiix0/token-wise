import type { Model } from "../catalog/types";
import type { AnalysisInput, Cohort } from "../domain/analysis-input";
import type { Workload } from "../domain/workload";
import { standardQuote } from "./baseline";
import { decimal } from "./decimal";
import { failure, isFailure } from "./errors";
import type { Failure } from "./errors";
import { exceedsLimits } from "./pricing";

const qualityRank = { frontier: 3, capable: 2, economical: 1 } as const;
const minimum = { "must-stay-frontier": 3, "good-enough": 2, "cheapest-that-works": 1 } as const;
const capabilities = ["vision", "tools", "structuredOutput"] as const;

export const stableCompare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;

export function evaluateCandidate(model: Model, workload: Workload, input: AnalysisInput, cohorts: Cohort[], exact: boolean) {
  if (model.availability !== "active") return failure("model-unavailable", "The model is not available.");
  if (!model.capabilities.tasks.includes(workload.task)) return failure("task-unsupported", "The model does not support this task.");
  const quality = model.quality[workload.task];
  if (quality.tier === "unknown" || !quality.sources.length)
    return failure("quality-unknown", "Task quality evidence is unavailable.");
  if (qualityRank[quality.tier] < minimum[workload.quality])
    return failure("quality-below-requirement", "The evidence-backed quality tier is below the requested minimum.");
  for (const capability of input.requiredCapabilities ?? []) {
    if (model.capabilities[capability] === false)
      return failure("capability-unsupported", "A required capability is unsupported.");
    if (model.capabilities[capability] === null)
      return failure("capability-unverified", `Required capability is unavailable or unverified: ${capability}.`);
  }
  const { contextKind, context, maxInput, maxOutput } = model.capabilities;
  for (const cohort of cohorts) {
    if (exceedsLimits(model, cohort))
      return failure("token-limit", "A request cohort exceeds a published input, output or context limit.");
    if ((cohort.outputTokens > 0 && maxOutput === null)
        || (cohort.inputTokens > 0 && maxInput === null && (contextKind !== "combined" || context === null)))
      return failure("limits-unverified", "Required model token limits could not be verified.");
  }
  const quote = standardQuote(model, cohorts, exact, input);
  return isFailure(quote) ? quote : { model, quality, quote, provisional: !exact || quote.assumptions.length > 0 };
}

type Eligible = Exclude<ReturnType<typeof evaluateCandidate>, Failure>;

export function compareCandidates(models: Model[], current: Model, workload: Workload, input: AnalysisInput, cohorts: Cohort[], exact: boolean, baselineUsd: string) {
  const eligible: Eligible[] = [];
  const decisions = models.filter(({ id }) => id !== current.id).map((model) => {
    const result = evaluateCandidate(model, workload, input, cohorts, exact);
    if (isFailure(result)) return { modelId: model.id, eligible: false, reason: result };
    eligible.push(result);
    return { modelId: model.id, eligible: true, reason: null };
  }).sort((a, b) => stableCompare(a.modelId, b.modelId));

  const baseline = decimal(baselineUsd);
  const cheaper = eligible.filter(({ quote }) => quote.monthly.compare(baseline) < 0)
    .sort((a, b) => a.quote.monthly.compare(b.quote.monthly) || stableCompare(a.model.id, b.model.id));
  const alternatives = cheaper.slice(0, 3).map(({ model, quality, quote, provisional }) => {
    const savings = baseline.sub(quote.monthly).toString();
    return {
      modelId: model.id, providerId: model.provider, provisional,
      rates: [...new Map(quote.rows.map(({ condition, inputRate, outputRate }) =>
        [JSON.stringify(condition), { condition, inputRate, outputRate }])).values()],
      baselineModelId: current.id, monthlyCost: quote.monthly.toString(), monthlySavings: savings,
      reduction: { numerator: decimal(savings).mul(decimal(100)).toString(), denominator: baselineUsd },
      quality, pricingSourceIds: model.pricing.sources,
      capabilityDifferences: capabilities.filter((key) => model.capabilities[key] !== current.capabilities[key])
        .map((key) => ({ capability: key, current: current.capabilities[key], candidate: model.capabilities[key] })),
      assumptions: [
        "Applies the supplied token counts to the candidate at uncached synchronous rates.",
        ...(!exact ? ["Average request sizes suggest provisional fit. Check individual requests before migrating."] : []),
        ...quote.assumptions,
      ],
      migration: model.provider === current.provider
        ? "Check request settings, output quality and tokenizer behavior."
        : "Validate endpoint compatibility, token counts and quality before migrating traffic.",
      limitations: [...model.caveats, "Evidence-backed task tiers do not establish production equivalence."],
    };
  });
  return { eligible, cheaper, alternatives, decisions };
}
