import { catalog } from "../catalog/catalog";
import type { AnalysisInput } from "../domain/analysis-input";
import type { Workload } from "../domain/workload";
import { analyzeWorkloads } from "../engine/analyze";

/** Illustrative traffic with verified catalog prices. The public screens do not consume this fixture. */
export const engineExampleWorkload: Workload = {
  id: "illustrative-code-workload",
  providerId: "anthropic", modelId: "anthropic.claude-opus-5-5",
  monthlyRequests: 1_000_000, averageInputTokens: 1_000, averageOutputTokens: 100,
  task: "code", quality: "good-enough", repeatedPrefixPercent: 51.2, batchEligiblePercent: 40,
};

const exampleInputs: AnalysisInput = {
  current: { kind: "standard" }, traffic: { kind: "homogeneous" },
  outputTokensIncludeReasoning: true, requiredCapabilities: ["vision", "structuredOutput"],
  batch: { maxDelayHours: 24 },
  caches: [{
    modelId: "anthropic.claude-sonnet-5-5", prefixTokens: 512, hitPercent: 75,
    writePercent: 25, ttlMinutes: 5, confirmedPrefixAndRetention: true,
  }],
};

export function runEngineExample() {
  return analyzeWorkloads([engineExampleWorkload], catalog, { [engineExampleWorkload.id]: exampleInputs });
}
