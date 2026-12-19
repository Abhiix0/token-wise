import { expect, test } from "vitest";
import { analysisResultSchema } from "../../../src/lib/domain/analysis";
import type { AnalysisInput } from "../../../src/lib/domain/analysis-input";
import { analyzeWorkloads } from "../../../src/lib/engine/analyze";
import { decimal, sum } from "../../../src/lib/engine/decimal";
import { cacheInput, confirmed, syntheticCatalog, syntheticModel, withOptimization, workload } from "./fixtures";

const base = syntheticModel("base", "2", "4");
const improved = syntheticModel("small", "0.5", "1");
const optimizedBase = withOptimization(base);
const batch = { maxDelayHours: 24 };
const run = (input: AnalysisInput = confirmed, models = [base], line = workload) =>
  analyzeWorkloads([line], syntheticCatalog(...models), { test: input });

test("annualizes exact monthly costs and validates the serializable contract", () => {
  const result = run();
  expect(result).toMatchObject({ status: "complete", totals: { baselineMonthly: "8", optimizedMonthly: "8", annualSavings: "0" } });
  expect(result.workloads[0].baseline?.annualCost).toBe("96");
  expect(analysisResultSchema.parse(JSON.parse(JSON.stringify(result)))).toEqual(result);
});

test("zero baseline returns zero savings and no percentage", () => {
  const result = run(confirmed, [syntheticModel("base", "0", "0")]);
  expect(result.totals).toMatchObject({ baselineMonthly: "0", optimizedMonthly: "0", monthlySavings: "0", reduction: null });
});

test.each([NaN, Infinity, -1, 1.5, "100", 1_000_000_001])("rejects invalid request volume %s", (monthlyRequests) => {
  const result = analyzeWorkloads([{ ...workload, monthlyRequests }], syntheticCatalog(base));
  expect(result).toMatchObject({ status: "invalid-input", totals: null });
});

test("rejects empty workloads, unknown models, mismatched providers and invalid catalogs", () => {
  expect(analyzeWorkloads([], syntheticCatalog(base)).status).toBe("invalid-input");
  expect(analyzeWorkloads([workload], syntheticCatalog(improved)).workloads[0].problems[0].code).toBe("provider-model");
  expect(analyzeWorkloads([{ ...workload, providerId: "anthropic" }], syntheticCatalog(base)).workloads[0].problems[0].code)
    .toBe("provider-model");
  expect(analyzeWorkloads([workload], syntheticCatalog(base, base)).problems[0].code).toBe("catalog-invalid");
});

test("unknown pricing never becomes zero", () => {
  const unknown = syntheticModel("base", "2", "4", {
    availability: "restricted", pricing: { mode: "unknown", sources: ["synthetic-evidence"], reason: "Unverified." },
  });
  const result = run(confirmed, [unknown]);
  expect(result).toMatchObject({ status: "unsupported-pricing", totals: null, workloads: [{ baseline: null }] });
});

test("labels visible output estimates when hidden reasoning counts are missing", () => {
  const reasoning = syntheticModel("base", "2", "4", {
    capabilities: { ...base.capabilities, reasoningBilling: "output-tokens" },
  });
  expect(run(confirmed, [reasoning])).toMatchObject({
    status: "conditional", totals: { baselineMonthly: "8" },
    workloads: [{ baseline: { assumptions: expect.arrayContaining([expect.stringContaining("Visible-output")]) } }],
  });
  expect(run({ ...confirmed, outputTokensIncludeReasoning: true }, [reasoning]).totals?.baselineMonthly).toBe("8");
});

test("recommends cheaper eligible models with an exact percentage ratio and sources", () => {
  const result = run(confirmed, [base, improved]);
  expect(result.totals).toMatchObject({ monthlySavings: "6", reduction: { numerator: "600", denominator: "8" } });
  expect(result.workloads[0].alternatives[0]).toMatchObject({
    modelId: "small", monthlyCost: "2", monthlySavings: "6", quality: { sources: ["synthetic-evidence"] },
  });
});

test.each([
  ["economical", "quality-below-requirement"], ["unknown", "quality-unknown"],
] as const)("rejects a cheaper candidate with %s quality", (tier, code) => {
  const quality = tier === "unknown" ? { tier, rationale: "Unverified synthetic quality." } as const
    : { ...base.quality.code, tier } as typeof base.quality.code;
  const candidate = { ...improved, quality: { ...improved.quality, code: quality } };
  const result = run(confirmed, [base, candidate]);
  expect(result.workloads[0].decisions).toMatchObject([{ eligible: false, reason: { code } }]);
  expect(result.workloads[0].alternatives).toEqual([]);
});

test("enforces frontier-only and permits economical when the caller requests it", () => {
  const economical = { ...improved, quality: { ...improved.quality, code: { tier: "economical" as const,
    rationale: "Synthetic evidence", sources: ["synthetic-evidence"], evidence: "documented-use-case" as const, limitations: "Synthetic" } } };
  const catalog = syntheticCatalog(base, economical);
  const options = { test: confirmed };
  expect(analyzeWorkloads([{ ...workload, quality: "must-stay-frontier" }], catalog, options).totals?.monthlySavings).toBe("0");
  expect(analyzeWorkloads([{ ...workload, quality: "cheapest-that-works" }], catalog, options).totals?.monthlySavings).toBe("6");
});

test("checks context and capabilities and marks average fit as provisional", () => {
  const visionless = { ...improved, capabilities: { ...improved.capabilities, vision: false } };
  const tiny = syntheticModel("tiny", "0.1", "0.1", { capabilities: { ...base.capabilities, maxInput: 100 } });
  expect(run({ ...confirmed, requiredCapabilities: ["vision"] }, [base, visionless, tiny]).workloads[0].decisions)
    .toMatchObject([{ reason: { code: "capability-unsupported" } }, { reason: { code: "token-limit" } }]);
  expect(run({ current: { kind: "standard" } }, [base, improved]).workloads[0])
    .toMatchObject({ status: "conditional", alternatives: [{ modelId: "small", provisional: true }] });
});

test("ranks by exact cost then stable identifier and keeps only three cheaper alternatives", () => {
  const others = ["z", "a", "b", "c"].map((id) => syntheticModel(id, "0.5", "1"));
  const result = run(confirmed, [base, ...others, syntheticModel("expensive", "10", "10")]);
  expect(result.workloads[0].alternatives.map(({ modelId }) => modelId)).toEqual(["a", "b", "c"]);
  expect(run(confirmed, [...others.reverse(), base]).workloads[0].selected?.modelIds).toEqual(["a"]);
});

// Isolate cache arithmetic from the automatic batch opportunity.
const runCache = (input: AnalysisInput, models: typeof base[]) =>
  run(input, models, { ...workload, batchEligiblePercent: 0 });

test("uses explicit cached-input pricing and reconciles cache token partitions", () => {
  const result = runCache({ ...confirmed, caches: [cacheInput] }, [optimizedBase]);
  expect(result.totals?.optimizedMonthly).toBe("6.65");
  expect(result.workloads[0].selected?.rows).toMatchObject([{
    cacheEligibleTokens: "1000000", cacheReadTokens: "750000", cacheWriteTokens: "250000",
    uncachedTokens: "1000000", cacheReadRate: "0.2", cacheWriteRate: "2", outputCost: "4",
  }]);
});

test("applies dedicated write price with the exact requested TTL", () => {
  const model = withOptimization(base, { write: true });
  expect(runCache({ ...confirmed, caches: [cacheInput] }, [model]).totals?.optimizedMonthly).toBe("6.9");
  expect(runCache({ ...confirmed, caches: [{ ...cacheInput, ttlMinutes: 5 }] }, [model]).workloads[0].opportunities)
    .toContainEqual(expect.objectContaining({ reason: expect.objectContaining({ code: "cache-ttl" }) }));
});

test("requires a verified minimum prefix and separate read/write shares", () => {
  const tooSmall = runCache({ ...confirmed, caches: [{ ...cacheInput, prefixTokens: 100 }] }, [optimizedBase]);
  expect(tooSmall.workloads[0].opportunities).toContainEqual(expect.objectContaining({ reason: expect.objectContaining({ code: "cache-prefix" }) }));
  expect(runCache(confirmed, [optimizedBase]).totals?.monthlySavings).toBe("0");
  const over = runCache({ ...confirmed, caches: [{ ...cacheInput, writePercent: 30 }] }, [optimizedBase]);
  expect(over).toMatchObject({ status: "invalid-input", savingsStatus: "invalid-input", totals: null,
    workloads: [{ baseline: { monthlyCost: "8" }, selected: null }] });
  expect(over.workloads[0].rejected).toContainEqual(expect.objectContaining({ reason: expect.objectContaining({ code: "cache-allocation" }) }));
});

test("includes cache storage charges and blocks missing token-hours", () => {
  const model = withOptimization(base, { storage: true });
  const stored = runCache({ ...confirmed, caches: [{ ...cacheInput, storageTokenHours: "500000" }] }, [model]);
  expect(stored.totals?.optimizedMonthly).toBe("7.15");
  expect(stored.workloads[0].selected?.storage).toMatchObject([{ rate: "1", cost: "0.5" }]);
  expect(runCache({ ...confirmed, caches: [cacheInput] }, [model]).totals?.optimizedMonthly).toBe("8");
});

test("does not select a loss-making cache", () => {
  const result = runCache({ ...confirmed, caches: [{ ...cacheInput, hitPercent: 0, writePercent: 100 }] }, [withOptimization(base, { write: true })]);
  expect(result.totals?.monthlySavings).toBe("0");
  expect(result.workloads[0].rejected).toContainEqual(expect.objectContaining({ reason: expect.objectContaining({ code: "no-net-savings" }) }));
});

test("prices partial batch traffic at the model-specific rate and honors delay", () => {
  const result = run({ ...confirmed, batch }, [optimizedBase]);
  expect(result.totals?.optimizedMonthly).toBe("6");
  expect(result.workloads[0].selected?.rows).toMatchObject([
    { mode: "standard", requests: "500", inputRate: "2" }, { mode: "batch", requests: "500", inputRate: "0.8", outputRate: "2.4" },
  ]);
  expect(run({ ...confirmed, batch: { maxDelayHours: 6 } }, [optimizedBase]).totals?.monthlySavings).toBe("0");
  expect(run({ ...confirmed, batch }).workloads[0].rejected).toContainEqual(expect.objectContaining({ reason: expect.objectContaining({ code: "batch-unavailable" }) }));
});

test("disjoint cache and batch conserve traffic and attribute the incremental savings", () => {
  const result = run({ ...confirmed, caches: [cacheInput], batch }, [optimizedBase]);
  const line = result.workloads[0];
  expect(line.selected?.id).toBe("base:disjoint");
  expect(line.selected?.rows).toMatchObject([
    { mode: "standard", requests: "500", cacheReadTokens: "375000" },
    { mode: "batch", requests: "500", cacheReadTokens: "0" },
  ]);
  expect(line.rejected).toContainEqual(expect.objectContaining({ reason: expect.objectContaining({ code: "cache-batch" }) }));
  expect(line.waterfall).toEqual([
    { lever: "cache", before: "8", after: "6.65", savings: "1.35" },
    { lever: "batch", before: "6.65", after: "5.325", savings: "1.325" },
  ]);
  expect(result.totals?.monthlySavings).toBe("2.675");
});

test("stacks only an explicit provider batch-cache rate on overlapping traffic", () => {
  const line = run({ ...confirmed, caches: [cacheInput], batch }, [withOptimization(base, { stack: true })]).workloads[0];
  expect(line.selected?.id).toBe("base:combined");
  expect(line.selected?.monthlyCost).toBe("5.055");
  expect(line.selected?.rows[1]).toMatchObject({ mode: "batch", cacheReadRate: "0.08" });
});

test("routing uses confirmed allocation and each model's own rate", () => {
  const routing = { rationale: "Synthetic cohort can delegate 25% of requests.", routes: [{ modelId: "base", percent: 75 }, { modelId: "small", percent: 25 }] };
  const line = run({ ...confirmed, routing }, [base, improved]).workloads[0];
  const routed = line.scenarios.find(({ id }) => id === "routing:standard");
  expect(routed).toMatchObject({ monthlyCost: "6.5", rows: [{ requests: "750" }, { requests: "250" }] });
  expect(run(confirmed, [base, improved]).workloads[0].opportunities)
    .toContainEqual(expect.objectContaining({ reason: expect.objectContaining({ code: "routing-segmentation" }) }));
  expect(run({ ...confirmed, routing: { ...routing, routes: [{ modelId: "base", percent: 75 }, { modelId: "small", percent: 30 }] } }, [base, improved]).workloads[0].rejected)
    .toContainEqual(expect.objectContaining({ reason: expect.objectContaining({ code: "routing-allocation" }) }));
  expect(run({ ...confirmed, routing }, [base]).workloads[0].rejected)
    .toContainEqual(expect.objectContaining({ reason: expect.objectContaining({ code: "routing-target" }) }));
});

test("applies Meterline only to remaining optimized expenditure and reconciles annual values", () => {
  const expensive = syntheticModel("base", "400", "200");
  const cheaper = syntheticModel("small", "200", "200");
  const before = run(confirmed, [expensive, cheaper]);
  const result = run({ ...confirmed, commitment: { eligiblePercentOfRemainingSpend: 100 } }, [expensive, cheaper]);
  expect(result.totals).toEqual(before.totals);
  expect(result.workloads[0].waterfall).toEqual(before.workloads[0].waterfall);
  expect(before.meterline).toBeNull();
  expect(result.meterline).toMatchObject({
    monthly: { baseline: "1000", providerOptimized: "600", providerSavings: "400", eligibleRemaining: "600",
      discount: "120", afterDiscount: "480", combinedSavings: "520" },
    annual: { baseline: "12000", providerOptimized: "7200", providerSavings: "4800", eligibleRemaining: "7200",
      discount: "1440", afterDiscount: "5760", combinedSavings: "6240" },
  });
  expect(run({ ...confirmed, commitment: { eligiblePercentOfRemainingSpend: 50 } }, [expensive, cheaper]).meterline?.monthly)
    .toMatchObject({ eligibleRemaining: "300", discount: "60", afterDiscount: "540", combinedSavings: "460" });
  expect(run({ ...confirmed, commitment: { eligiblePercentOfStandardSpend: 50 } }).meterline?.monthly)
    .toMatchObject({ providerSavings: "0", eligibleRemaining: "4", discount: "0.8", afterDiscount: "7.2" });
  expect(run({ ...confirmed, commitment: { eligiblePercentOfRemainingSpend: 100 } }, [syntheticModel("base", "0", "0")])
    .meterline?.monthly).toMatchObject({ discount: "0", afterDiscount: "0", combinedSavings: "0" });
});

test("excludes existing optimizations and preserves observed baseline spend", () => {
  const result = run({ ...confirmed, batch, caches: [cacheInput],
    current: { kind: "observed", monthlyUsd: "5.4", evidence: "Synthetic comparable usage invoice.", optimizations: ["batch", "cache", "commitment"] },
    commitment: { eligiblePercentOfStandardSpend: 100 },
  }, [optimizedBase]);
  expect(result.totals).toMatchObject({ baselineMonthly: "5.4", optimizedMonthly: "5.4", monthlySavings: "0" });
  expect(result.workloads[0].baseline?.inputCost).toBeNull();
  expect(result.workloads[0].scenarios).toHaveLength(1);
});

test("unknown current utilization and unresolved workloads cannot inflate confirmed totals", () => {
  const assumed = run({ traffic: confirmed.traffic }, [base, improved]);
  expect(assumed).toMatchObject({ totals: { baselineMonthly: "8", optimizedMonthly: "2" }, status: "conditional",
    workloads: [{ savingsStatus: "conditional", baseline: { basis: "assumed-standard" } }] });
  const second = { ...workload, id: "another", modelId: "missing" };
  expect(analyzeWorkloads([workload, second], syntheticCatalog(base), { test: confirmed }))
    .toMatchObject({ totals: null, partialTotals: { workloadCount: 1, totals: { baselineMonthly: "8" } },
      workloads: [{ workloadId: "another", baseline: null }, { workloadId: "test" }] });
});

test("aggregates dollars, not workload percentages, independently of input order", () => {
  const second = { ...workload, id: "second" };
  const catalog = syntheticCatalog(optimizedBase);
  const options = { test: { ...confirmed, batch }, second: { ...confirmed, batch: { maxDelayHours: 1 } } };
  const result = analyzeWorkloads([workload, second], catalog, options);
  expect(result.totals).toMatchObject({ baselineMonthly: "16", optimizedMonthly: "14", monthlySavings: "2", annualSavings: "24", reduction: { numerator: "200", denominator: "16" } });
  expect(analyzeWorkloads([second, workload], catalog, options)).toEqual(result);
  expect(analyzeWorkloads([workload, second], catalog, options)).toEqual(result);
});

test("bounded mixed fractions conserve tokens and reconcile exact selected savings", () => {
  const catalog = syntheticCatalog(optimizedBase);
  for (let i = 1; i <= 20; i++) {
    const options = { test: { ...confirmed, batch, caches: [{ ...cacheInput, hitPercent: i * 3.125, writePercent: 20 }] } };
    const result = analyzeWorkloads([{ ...workload, batchEligiblePercent: i * 2.375 }], catalog, options);
    const line = result.workloads[0];
    expect(line.status).toBe("complete");
    expect(sum(line.waterfall.map(({ savings }) => decimal(savings))).toString()).toBe(result.totals?.monthlySavings);
    expect(sum(line.selected!.rows.map(({ requests }) => decimal(requests))).toString()).toBe("1000");
    expect(decimal(line.selected!.monthlyCost).compare(decimal("8"))).toBeLessThanOrEqual(0);
  }
});

test("normal workload fields produce provisional comparisons and batch quotes", () => {
  expect(analyzeWorkloads([workload], syntheticCatalog(optimizedBase, improved))).toMatchObject({
    status: "conditional",
    totals: { baselineMonthly: "8", optimizedMonthly: "2", monthlySavings: "6" },
    workloads: [{ estimationMode: "quick", savingsStatus: "conditional",
      alternatives: [{ modelId: "small", provisional: true }],
      scenarios: expect.arrayContaining([expect.objectContaining({ id: "base:batch", monthlyCost: "6" })]) }],
  });
  expect(run(confirmed, [optimizedBase], { ...workload, batchEligiblePercent: 100 }).totals?.optimizedMonthly).toBe("4");
});

test("average-only band pricing is a labeled homogeneous approximation", () => {
  const banded = syntheticModel("base", "2", "4");
  banded.pricing = {
    mode: "input-banded", currency: "USD", unit: "per-million-tokens", calculation: "requires-request-level-input",
    sources: ["synthetic-evidence"], conditions: "Synthetic input threshold.",
    bands: [{ condition: { kind: "input-at-most", tokens: 2000 }, input: "2", output: "4" },
      { condition: { kind: "input-over", tokens: 2000 }, input: "5", output: "8" }],
  };
  expect(analyzeWorkloads([workload], syntheticCatalog(banded))).toMatchObject({
    totals: { baselineMonthly: "8" }, status: "conditional",
    workloads: [{ baseline: { assumptions: expect.arrayContaining([expect.stringContaining("Homogeneous approximation")]) } }],
  });
});

test("mixed routing preserves the established model even with unknown task evidence", () => {
  const established = { ...base, quality: { ...base.quality, code: { tier: "unknown", rationale: "No workload evidence." } as const } };
  const peer = syntheticModel("peer", "1", "2");
  const routing = { rationale: "Delegate the easier quarter of the workload.",
    routes: [{ modelId: "base", percent: 75 }, { modelId: "small", percent: 25 }] };
  const result = run({ ...confirmed, routing }, [established, improved, peer]);
  expect(result.workloads[0].scenarios).toContainEqual(expect.objectContaining({ id: "routing:standard", monthlyCost: "6.5" }));
  expect(result.workloads[0].selected).toMatchObject({ id: "small:standard", levers: ["replacement"], monthlySavings: "6" });
  for (const [routes, code] of [
    [[{ modelId: "peer", percent: 75 }, routing.routes[1]], "routing-current"],
    [[{ modelId: "base", percent: 75 }, { modelId: "base", percent: 25 }], "routing-allocation"],
    [[{ modelId: "base", percent: 75 }, { modelId: "missing", percent: 25 }], "routing-target"],
  ] as const) {
    expect(run({ ...confirmed, routing: { ...routing, routes: [...routes] } }, [established, improved, peer]).workloads[0].rejected)
      .toContainEqual(expect.objectContaining({ reason: expect.objectContaining({ code }) }));
  }
});

test("zero evaluated savings and unknown optimization savings are distinct", () => {
  expect(runCache(confirmed, [optimizedBase]).workloads[0].savingsStatus).toBe("insufficient-information");
  expect(runCache({ ...confirmed, caches: [cacheInput] }, [withOptimization(base, { write: true })]).totals).not.toBeNull();
  expect(runCache({ ...confirmed, caches: [{ ...cacheInput, hitPercent: 0, writePercent: 100 }] },
    [withOptimization(base, { write: true })]).workloads[0].savingsStatus).toBe("zero-evaluated");
});

test("unknown capability leaves cheaper scenarios unresolved", () => {
  const unknown = { ...improved, capabilities: { ...improved.capabilities, vision: null } };
  const line = { ...workload, repeatedPrefixPercent: 0, batchEligiblePercent: 0 };
  expect(run({ ...confirmed, requiredCapabilities: ["vision"] }, [base, unknown], line))
    .toMatchObject({ savingsStatus: "insufficient-information", workloads: [{
      decisions: [{ eligible: false, reason: { code: "capability-unverified" } }],
    }] });
});

test("rejects entirely idle sets while preserving idle lines in a valid set", () => {
  const idle = { ...workload, id: "idle", monthlyRequests: 0 };
  const snapshot = syntheticCatalog(base);
  expect(analyzeWorkloads([idle], snapshot).status).toBe("invalid-input");
  expect(analyzeWorkloads([idle, workload], snapshot).workloads[0].baseline?.monthlyCost).toBe("0");
});
