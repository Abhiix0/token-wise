import { expect, test } from "vitest";
import { catalog } from "../../../src/lib/catalog/catalog";
import { analyzeWorkloads } from "../../../src/lib/engine/analyze";
import { runEngineExample } from "../../../src/lib/fixtures/engine-example";
import { evaluateCandidate } from "../../../src/lib/engine/eligibility";
import { getModel } from "../../../src/lib/catalog/queries";
import { confirmed, syntheticCatalog, syntheticModel, withOptimization, workload } from "./fixtures";

test("real catalog example reconciles the independently worked Opus to Sonnet estimate", () => {
  const result = runEngineExample();
  expect(result).toMatchObject({ status: "complete", totals: {
    baselineMonthly: "6000", optimizedMonthly: "1867.52", monthlySavings: "4132.48", annualSavings: "49589.76",
  } });
  expect(result.workloads[0].selected?.modelIds).toEqual(["anthropic.claude-sonnet-5-5"]);
  expect(result.workloads[0].waterfall).toEqual([
    { lever: "replacement", before: "6000", after: "3000", savings: "3000" },
    { lever: "cache", before: "3000", after: "2334.4", savings: "665.6" },
    { lever: "batch", before: "2334.4", after: "1867.52", savings: "466.88" },
  ]);
});

test("production scheduled prices need explicit peak and off-peak allocations", () => {
  const scheduled = { ...workload, providerId: "deepseek", modelId: "deepseek.deepseek-flash" };
  const details = { ...confirmed, outputTokensIncludeReasoning: true };
  expect(analyzeWorkloads([scheduled], catalog, { test: details }).workloads[0]).toMatchObject({
    problems: [{ code: "traffic-schedule" }],
    scheduleEstimates: [{ period: "peak", monthlyCost: "1.8" }, { period: "off-peak", monthlyCost: "0.9" }],
  });
  const result = analyzeWorkloads([scheduled], catalog, { test: { ...details, traffic: { kind: "distribution", cohorts: [
    { requests: 200, inputTokens: 2_000, outputTokens: 1_000, period: "peak" },
    { requests: 800, inputTokens: 2_000, outputTokens: 1_000, period: "off-peak" },
  ] } } });
  expect(result.totals?.baselineMonthly).toBe("1.08");
});

test("production Groq displayed cache rates remain excluded from confirmed optimization", () => {
  const groq = { ...workload, providerId: "groq", modelId: "groq.openai.gpt-oss-120b" };
  const result = analyzeWorkloads([groq], catalog, { test: {
    ...confirmed, outputTokensIncludeReasoning: true, caches: [{
      modelId: groq.modelId, prefixTokens: 1_000, hitPercent: 100, writePercent: 0,
      ttlMinutes: 120, confirmedPrefixAndRetention: true,
    }],
  } });
  expect(result.workloads[0].rejected).toContainEqual(expect.objectContaining({ reason: expect.objectContaining({ code: "cache-rate-precision" }) }));
  expect(result.workloads[0].selected?.levers).not.toContain("cache");
});

test("Sol rejects input beyond its independent limit even within combined context", () => {
  const sol = getModel("openai.gpt-6.2-sol")!;
  const options = { ...confirmed, outputTokensIncludeReasoning: true };
  const largest = { requests: 1, inputTokens: 922_000, outputTokens: 100 };
  expect(evaluateCandidate(sol, workload, options, [largest], true)).toHaveProperty("quote");
  expect(evaluateCandidate(sol, workload, options, [{ ...largest, inputTokens: 922_001 }], true)).toMatchObject({ code: "token-limit" });
});

test("frozen replacement, cache and batch arithmetic survives catalog price changes", () => {
  const candidate = withOptimization(syntheticModel("candidate", "2", "10"), { stack: true, write: true });
  if (candidate.pricing.mode !== "flat" || candidate.caching.status !== "supported") throw new Error("Invalid historical fixture template");
  candidate.caching.minimumPrefix = 512;
  candidate.pricing.bands[0] = {
    condition: { kind: "all" }, input: "2", output: "10",
    cache: { read: "0.10", writes: [{ ttlMinutes: 5, price: "2.50" }] },
    batch: { input: "1", output: "5", cachedInput: "0.05", cacheWrites: [{ ttlMinutes: 5, price: "1.25" }] },
  };
  const historic = { ...workload, monthlyRequests: 1_000_000, averageInputTokens: 1_000,
    averageOutputTokens: 100, repeatedPrefixPercent: 51.2, batchEligiblePercent: 40 };
  const result = analyzeWorkloads([historic], syntheticCatalog(syntheticModel("base", "4", "20"), candidate), { test: {
    ...confirmed, batch: { maxDelayHours: 24 },
    caches: [{ modelId: "candidate", prefixTokens: 512, hitPercent: 75, writePercent: 25,
      ttlMinutes: 5, confirmedPrefixAndRetention: true }],
  } });
  expect(result.waterfall.map(({ after }) => after)).toEqual(["3000", "2334.4", "1867.52"]);
  expect(result.totals).toMatchObject({ baselineMonthly: "6000", monthlySavings: "4132.48", annualSavings: "49589.76" });
});
