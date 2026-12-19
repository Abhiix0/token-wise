import { expect, test } from "vitest";
import { standardQuote } from "../../../src/lib/engine/baseline";
import { decimal } from "../../../src/lib/engine/decimal";
import { resolveRate, resolveTraffic } from "../../../src/lib/engine/pricing";
import type { Model } from "../../../src/lib/catalog/types";
import { syntheticModel, workload } from "./fixtures";

const cohort = { requests: 1_000, inputTokens: 2_000, outputTokens: 1_000 };
const model = syntheticModel("base", "2", "4");

test("charges standard input and output separately in dollars per million tokens", () => {
  const quote = standardQuote(model, [cohort], true, {});
  expect(quote).toMatchObject({ rows: [{ inputTokens: "2000000", outputTokens: "1000000", inputCost: "4", outputCost: "4" }] });
  if ("monthly" in quote) expect(quote.monthly.toString()).toBe("8");
  else throw new Error("Expected standard quote");
});

test("preserves zero output, tiny rates and large token counts", () => {
  const quote = standardQuote(syntheticModel("base", "0.0000000001234", "1"),
    [{ requests: 1_000_000_000, inputTokens: 100_000, outputTokens: 0 }], true, {});
  expect(quote).toMatchObject({ rows: [{ inputTokens: "100000000000000", inputCost: "0.01234", outputCost: "0" }] });
  expect(decimal("0.000005").mul(decimal("0.125")).toString()).toBe("0.000000625");
});

const banded = syntheticModel("base", "2", "4", {
  pricing: {
    mode: "input-banded", calculation: "requires-request-level-input", currency: "USD", unit: "per-million-tokens",
    conditions: "Synthetic threshold.", sources: ["synthetic-evidence"],
    bands: [
      { condition: { kind: "input-at-most", tokens: 2_000 }, input: "2", output: "4" },
      { condition: { kind: "input-over", tokens: 2_000 }, input: "8", output: "12" },
    ],
  },
});

test("requires exact request sizes for bands and prices each cohort independently", () => {
  expect(resolveRate(banded, cohort, false)).toMatchObject({ code: "request-size" });
  const quote = standardQuote(banded, [
    { ...cohort, requests: 500, inputTokens: 1_000 },
    { ...cohort, requests: 500, inputTokens: 3_000 },
  ], true, {});
  expect(quote).toMatchObject({ rows: [{ inputCost: "1", outputCost: "2" }, { inputCost: "12", outputCost: "6" }] });
  if ("monthly" in quote) expect(quote.monthly.toString()).toBe("21");
  else throw new Error("Expected banded quote");
  expect(resolveRate(banded, cohort, true)).toMatchObject({ input: "2" });
});

test("requires scheduled allocation across request cohorts and reconciled token totals", () => {
  const pricing: Model["pricing"] = {
    mode: "scheduled", calculation: "requires-traffic-schedule", currency: "USD", unit: "per-million-tokens",
    conditions: "Synthetic periods.", sources: ["synthetic-evidence"],
    bands: [
      { condition: { kind: "schedule", period: "peak" }, input: "2", output: "4" },
      { condition: { kind: "schedule", period: "off-peak" }, input: "1", output: "2" },
    ],
  };
  const scheduled = syntheticModel("base", "2", "4", { pricing });
  expect(resolveRate(scheduled, cohort, true)).toMatchObject({ code: "traffic-schedule" });
  expect(resolveTraffic(workload, { traffic: { kind: "distribution", cohorts: [{ ...cohort, requests: 999 }] } }))
    .toMatchObject({ code: "traffic-totals" });
  const quote = standardQuote(scheduled, [
    { ...cohort, requests: 250, period: "peak" }, { ...cohort, requests: 750, period: "off-peak" },
  ], true, {});
  if ("monthly" in quote) expect(quote.monthly.toString()).toBe("5");
  else throw new Error("Expected scheduled quote");
});
