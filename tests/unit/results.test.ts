import { describe, expect, test } from "vitest";
import { analysisResponseSchema, createSnapshot, parseSnapshot, routingEvidence } from "../../src/lib/domain/analysis-snapshot";
import { routingAllocation } from "../../src/lib/domain/routing-input";
import { runEngineExample, engineExampleWorkload } from "../../src/lib/fixtures/engine-example";
import { POST } from "../../src/app/api/workloads/route";
import { analyzeWorkloads } from "../../src/lib/engine/analyze";
import { conversionState, percentage, routingShares, savingsKnown, sourcesFor, tokenRate, usd } from "../../src/lib/results/presentation";
import { syntheticCatalog, syntheticModel, workload, confirmed } from "./engine/fixtures";

const analysis = runEngineExample();
const catalogVersion = analysis.catalogVersion!;
const reviewed = { version: 1 as const, catalogVersion, workloads: [engineExampleWorkload], optionsByWorkloadId: {} };
const timestamp = "2026-12-19T18:00:00.000Z";

describe("reviewed snapshots", () => {
  test("validates the entire response and round-trips the reviewed snapshot", () => {
    expect(analysisResponseSchema.safeParse({ version: 1, analysis }).success).toBe(true);
    expect(analysisResponseSchema.safeParse({ version: 1, analysis: { schemaVersion: "2" } }).success).toBe(false);
    expect(analysisResponseSchema.safeParse({ version: 1, analysis: { ...analysis, waterfall: [{ before: "6000" }] } }).success).toBe(false);
    const snapshot = createSnapshot(reviewed, analysis, timestamp);
    expect(snapshot.success).toBe(true);
    expect(parseSnapshot(JSON.stringify(snapshot.data), catalogVersion)).toEqual(snapshot.data);
    expect(parseSnapshot(JSON.stringify(snapshot.data), "obsolete")).toBeNull();
    expect(parseSnapshot(JSON.stringify({ ...snapshot.data, version: 0 }), catalogVersion)).toBeNull();
    expect(parseSnapshot("{corrupt", catalogVersion)).toBeNull();
  });

  test("associates results by exact stable ID regardless of server ordering", () => {
    const base = syntheticModel("base", "2", "4");
    const catalog = syntheticCatalog(base);
    const workloads = [{ ...workload, id: "z-last" }, { ...workload, id: "a-first" }];
    const result = analyzeWorkloads(workloads, catalog);
    const submission = { ...reviewed, catalogVersion: catalog.version, workloads };
    expect(result.workloads.map(({ workloadId }) => workloadId)).toEqual(["a-first", "z-last"]);
    expect(createSnapshot(submission, result, timestamp).success).toBe(true);
    expect(createSnapshot({ ...submission, workloads: [{ ...workload, id: "elsewhere" }, workloads[1]] }, result, timestamp).success).toBe(false);
    expect(createSnapshot({ ...submission, workloads: [{ ...workloads[0], modelId: "different" }, workloads[1]] }, result, timestamp).success).toBe(false);
  });

  test("does not retain free-text financial evidence or a private routing rationale", () => {
    const route = routingAllocation(engineExampleWorkload.modelId, "candidate", "25", "private team label", "hypothetical")!;
    const result = createSnapshot({ ...reviewed,
      optionsByWorkloadId: { [engineExampleWorkload.id]: { routing: route, current: {
        kind: "observed", monthlyUsd: "6000", optimizations: [], evidence: "private invoice notes",
      } } },
    }, analysis, timestamp);
    expect(result.success).toBe(true);
    const json = JSON.stringify(result.data);
    expect(json).toContain(routingEvidence);
    expect(json).not.toContain("private");
  });
});

test.each([
  ["0", "$0"], ["0.00000001", "<$0.01"], ["0.015", "$0.02"], ["49.995", "$50"],
  ["1234567890123456789012345.67", "$1,234,567,890,123,456,789,012,345.67"],
  [null, "Unavailable"],
])("formats %s USD without a floating-point conversion", (value, expected) => {
  expect(usd(value)).toBe(expected);
});

test("formats precise token rates and ratios with undefined and zero denominators", () => {
  expect(tokenRate("0.00013")).toBe("$0.00013");
  expect(percentage(null)).toBeNull();
  expect(percentage({ numerator: "0", denominator: "0" })).toBeNull();
  expect(percentage({ numerator: "1", denominator: "3" })).toBe("0.33%");
});

test.each([["49.99", "low"], ["50.00", "ordinary"], ["1000.00", "ordinary"], ["1000.01", "high"]] as const)(
  "uses exact monthly provider savings at the %s boundary", (amount, kind) => {
    expect(conversionState({ ...analysis, totals: { ...analysis.totals!, providerMonthlySavings: amount },
      savingsStatus: "positive" }).kind).toBe(kind);
  },
);

test("distinguishes quantified zero, partial, conditional and unknown savings", () => {
  expect(conversionState({ ...analysis, savingsStatus: "zero-evaluated",
    totals: { ...analysis.totals!, providerMonthlySavings: "0" } }).kind).toBe("efficient");
  expect(conversionState({ ...analysis, savingsStatus: "insufficient-information" }).kind).toBe("unknown");
  expect(conversionState({ ...analysis, status: "conditional", savingsStatus: "conditional" }).kind).toBe("high");
  expect(conversionState({ ...analysis, totals: null,
    partialTotals: { totals: analysis.totals!, workloadCount: 1, conditional: false } }).kind).toBe("unknown");
  expect(savingsKnown("conditional", "0")).toBe(false);
});

test("prices and formats the independent replacement, cache and batch example exactly", () => {
  expect(analysis.waterfall.map(({ before, after, lever }) => [usd(before), usd(after), lever])).toEqual([
    ["$6,000", "$3,000", "replacement"], ["$3,000", "$2,334.40", "cache"], ["$2,334.40", "$1,867.52", "batch"],
  ]);
  expect(usd(analysis.totals?.annualSavings)).toBe("$49,589.76");
});

test("the routing option preserves the $8 baseline, $6.50 plan and $1.50 savings", () => {
  const routing = routingAllocation("base", "small", "25", "Easier requests", "hypothetical");
  expect(routing?.routes.map(({ percent }) => percent)).toEqual([75, 25]);
  const catalog = syntheticCatalog(syntheticModel("base", "2", "4"), syntheticModel("small", "0.5", "1"));
  const result = analyzeWorkloads([workload], catalog, { [workload.id]: { ...confirmed, routing: routing! } });
  const line = result.workloads[0];
  const routed = line.scenarios.find(({ id }) => id === "routing:standard")!;
  expect([usd(line.baseline?.monthlyCost), usd(routed.monthlyCost), usd(routed.monthlySavings)]).toEqual(["$8", "$6.50", "$1.50"]);
  expect(routingShares(routed)).toEqual([{ modelId: "base", share: "75%" }, { modelId: "small", share: "25%" }]);
  for (const amount of ["0", "100", "25.12345", "NaN", ""]) {
    expect(routingAllocation("base", "small", amount, "Explanation", "confirmed")).toBeNull();
  }
});

test("Meterline formats the independent remaining-spend example without changing the provider waterfall", () => {
  const catalog = syntheticCatalog(syntheticModel("base", "250", "500"), syntheticModel("small", "150", "300"));
  const configuration = { ...confirmed, commitment: { eligiblePercentOfRemainingSpend: 100 } };
  const result = analyzeWorkloads([workload], catalog, { [workload.id]: configuration });
  const meterline = result.meterline!;
  expect([meterline.monthly.baseline, meterline.monthly.providerOptimized, meterline.monthly.discount,
    meterline.monthly.afterDiscount, meterline.annual.combinedSavings].map(usd)).toEqual(["$1,000", "$600", "$120", "$480", "$6,240"]);
  expect(result.waterfall.at(-1)?.after).toBe("600");
  expect(conversionState({ ...result, meterline: { ...meterline,
    monthly: { ...meterline.monthly, combinedSavings: "1000.01" } } }))
    .toMatchObject({ kind: "ordinary", hypotheticalCrossing: true });
});

test("reports unavailable evidence without guessing or mixing catalog versions", () => {
  const { sources, version } = syntheticCatalog(syntheticModel("base", "2", "4"));
  const index = Object.fromEntries(sources.map((source) => [source.id, source]));
  expect(sourcesFor([sources[0].id, "unknown"], index, version, version)).toEqual({ found: sources, missing: true });
  expect(sourcesFor([sources[0].id], index, "older", version)).toEqual({ found: [], missing: true });
});

test("observed baseline keeps a single grouped attribution", () => {
  const catalog = syntheticCatalog(syntheticModel("base", "2", "4"), syntheticModel("small", "0.5", "1"));
  const result = analyzeWorkloads([workload], catalog, { [workload.id]: {
    ...confirmed, current: { kind: "observed", monthlyUsd: "10", evidence: "Invoice", optimizations: [] },
  } });
  expect(result.waterfall).toEqual([{ lever: "grouped", before: "10", after: "2", savings: "8" }]);
});

test("the real POST omits supplied private context from the analysis receipt", async () => {
  const line = engineExampleWorkload;
  const body = { ...reviewed, optionsByWorkloadId: { [line.id]: {
    current: { kind: "observed", monthlyUsd: "6000", optimizations: [], evidence: "private invoice identifier" },
    traffic: { kind: "homogeneous" }, outputTokensIncludeReasoning: true,
    routing: routingAllocation(line.modelId, "anthropic.claude-sonnet-5-5", "25", "private support label", "hypothetical"),
  } } };
  const response = await POST(new Request("https://tokenwise.invalid/api/workloads", {
    method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" },
  }));
  expect(response.status).toBe(200);
  const text = await response.text();
  expect(text).not.toMatch(/private invoice identifier|private support label/);
  expect(analysisResponseSchema.safeParse(JSON.parse(text)).success).toBe(true);
});
