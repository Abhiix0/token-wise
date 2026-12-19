import { describe, expect, test } from "vitest";
import { catalog } from "../../src/lib/catalog/catalog";
import { canCombineBatchAndCache, getModel, getModelPricing, getTaskQuality, isProviderModel, listActiveProviders, listAvailableModels, resolveSources } from "../../src/lib/catalog/queries";
import { catalogSchema, decimalPriceSchema, modelSchema, providerIds } from "../../src/lib/catalog/schema";

describe("catalog integrity", () => {
  const astra = getModel("openai.gpt-6.3-astra")!;
  const large = getModel("mistral.mistral-large-4-0")!;

  test("all production entries validate and six provider categories are represented", () => {
    expect(catalogSchema.safeParse(catalog).success).toBe(true);
    expect(catalog.models).toHaveLength(18);
    expect(listActiveProviders().map(({ id }) => id)).toEqual(providerIds);
  });

  test("duplicate stable IDs and unknown providers fail validation", () => {
    expect(catalogSchema.safeParse({ ...catalog, models: [...catalog.models, astra] }).success).toBe(false);
    expect(modelSchema.safeParse({ ...astra, provider: "other" }).success).toBe(false);
  });

  test("source references resolve to the associated model and provider", () => {
    expect(resolveSources(astra.pricing.sources).map(({ provider }) => provider)).toEqual(["openai"]);
    const broken = { ...astra, pricing: { ...astra.pricing, sources: ["mistral-pricing"] } };
    expect(catalogSchema.safeParse({ ...catalog, models: [broken] }).success).toBe(false);
    expect(() => resolveSources(["absent-source"])).toThrow("Unknown catalog source");
  });

  test.each(["-0.1", "$0.01", "0,01", "1e-3", "", NaN, 0.1])("rejects malformed price %s", (price) => {
    expect(decimalPriceSchema.safeParse(price).success).toBe(false);
  });

  test("only the documented currency and rate unit are accepted", () => {
    expect(modelSchema.safeParse({ ...astra, pricing: { ...astra.pricing, unit: "per-token" } }).success).toBe(false);
    expect(modelSchema.safeParse({ ...astra, pricing: { ...astra.pricing, currency: "EUR" } }).success).toBe(false);
  });

  test("unknown pricing cannot pass as a zero rate or an active baseline", () => {
    expect(getModelPricing("missing")).toBeUndefined();
    const unknown = { mode: "unknown", reason: "Unverified", sources: ["openai-pricing"] };
    expect(modelSchema.safeParse({ ...astra, pricing: unknown }).success).toBe(false);
    expect(modelSchema.safeParse({ ...astra, availability: "restricted", pricing: unknown }).success).toBe(true);
    expect(modelSchema.safeParse({ ...astra, availability: "restricted", pricing: { ...unknown, input: "0" } }).success).toBe(false);
  });

  test.each(["caching", "batch"] as const)("unsupported %s rejects usable rates", (feature) => {
    expect(modelSchema.safeParse({
      ...astra, [feature]: { status: "unsupported", reason: "Unavailable", sources: ["openai-pricing"] },
    }).success).toBe(false);
  });

  test("conditional prices retain exact eligibility and no implicit default", () => {
    const price = getModelPricing(astra.id);
    expect(price).toMatchObject({
      mode: "input-banded", calculation: "requires-request-level-input",
      bands: [
        { condition: { kind: "input-at-most", tokens: 272000 }, input: "8" },
        { condition: { kind: "input-over", tokens: 272000 }, input: "16" },
      ],
    });
    expect(modelSchema.safeParse({ ...astra, pricing: { ...price, bands: [{ condition: { kind: "all" }, input: "8", output: "40" }] } }).success).toBe(false);
    expect(getModelPricing("deepseek.deepseek-v4-pro")).toMatchObject({ mode: "scheduled", calculation: "requires-traffic-schedule" });
  });

  test("unknown and explicitly unsupported cache compatibility block stacking", () => {
    expect(canCombineBatchAndCache(large)).toBe(false);
    expect(canCombineBatchAndCache(getModel("groq.openai.gpt-oss-120b")!)).toBe(false);
    expect(canCombineBatchAndCache(astra)).toBe(true);
  });

  test("classified tasks require evidence and unknown classifications stay explicit", () => {
    expect(getTaskQuality(astra.id, "code")).toMatchObject({ tier: "frontier", sources: ["openai-models"] });
    expect(getTaskQuality(astra.id, "summarization")?.tier).toBe("unknown");
    expect(modelSchema.safeParse({ ...astra, quality: { ...astra.quality, code: { ...astra.quality.code, sources: [] } } }).success).toBe(false);
  });

  test("ordering is deterministic and deprecated models are absent from selections", () => {
    const expected = listAvailableModels("openai").map(({ id }) => id);
    expect(listAvailableModels("openai", [...catalog.models].reverse()).map(({ id }) => id)).toEqual(expected);
    expect(listAvailableModels("openai", [{ ...astra, availability: "deprecated" }])).toEqual([]);
    expect(isProviderModel("anthropic", astra.id)).toBe(false);
    expect(isProviderModel("openai", astra.id)).toBe(true);
  });
});
