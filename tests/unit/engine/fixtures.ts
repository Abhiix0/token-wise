import { taskSchema } from "../../../src/lib/catalog/schema";
import type { Catalog, Model, Task } from "../../../src/lib/catalog/types";
import type { AnalysisInput } from "../../../src/lib/domain/analysis-input";
import type { Workload } from "../../../src/lib/domain/workload";

const version = "synthetic-engine-v1";
const refs = ["synthetic-evidence"];
const tasks = taskSchema.options;
const quality = Object.fromEntries(tasks.map((task) => [task,
  { tier: "capable", rationale: "Synthetic quality for engine tests.", sources: refs, evidence: "documented-use-case", limitations: "No production evidence." },
])) as Record<Task, Model["quality"][Task]>;

export function syntheticModel(id: string, input: string, output: string, overrides: Partial<Model> = {}): Model {
  return {
    id, provider: "openai", developer: "Synthetic fixture", apiId: id, name: id,
    version, checkedAt: "2000-01-01", availability: "active", productTier: "balanced",
    pricing: {
      mode: "flat", currency: "USD", unit: "per-million-tokens", calculation: "standard-text",
      conditions: "Synthetic rates, never for production.", sources: refs,
      bands: [{ condition: { kind: "all" }, input, output }],
    },
    capabilities: {
      context: 200_000, maxInput: 180_000, maxOutput: 20_000, contextKind: "combined", tasks: [...tasks],
      vision: true, tools: true, structuredOutput: true, reasoningBilling: "not-applicable",
      restrictions: "Synthetic fixture.", sources: refs,
    },
    caching: { status: "unsupported", reason: "Disabled in synthetic base fixture.", sources: refs },
    batch: { status: "unsupported", reason: "Disabled in synthetic base fixture.", sources: refs },
    quality, caveats: ["Synthetic, independent pricing fixture."],
    ...overrides,
  };
}

export function syntheticCatalog(...models: Model[]): Catalog {
  return {
    version, models, sources: [{
      id: refs[0], provider: "openai", title: "Synthetic engine test fixture", url: "https://example.invalid/synthetic",
      checkedAt: "2000-01-01", models: models.map(({ apiId }) => apiId),
      claims: "Manually specified inputs for unit tests.", limitations: "Synthetic rates. Never use as provider evidence.",
    }],
  };
}

export const workload: Workload = {
  id: "test", providerId: "openai", modelId: "base", monthlyRequests: 1_000,
  averageInputTokens: 2_000, averageOutputTokens: 1_000, task: "code",
  quality: "good-enough", repeatedPrefixPercent: 50, batchEligiblePercent: 50,
};

export const confirmed: AnalysisInput = { current: { kind: "standard" }, traffic: { kind: "homogeneous" } };

export function withOptimization(model: Model, settings: { stack?: boolean; storage?: boolean; write?: boolean } = {}): Model {
  if (model.pricing.mode !== "flat") throw new Error("Expected synthetic flat model.");
  return {
    ...model,
    caching: {
      status: "supported", method: "explicit", minimumPrefix: 256, retention: "Synthetic 30 minute TTL",
      writeBilling: settings.write ? "priced" : "standard-input", restrictions: "Synthetic exact prefix", sources: refs,
    },
    batch: {
      status: "supported", windowHours: 24, restrictions: "Synthetic 24 hour completion",
      cacheCompatibility: settings.stack ? "supported" : "unknown", sources: refs,
    },
    pricing: { ...model.pricing, bands: [{
      ...model.pricing.bands[0],
      cache: { read: "0.2", writes: settings.write ? [{ ttlMinutes: 30, price: "3" }] : [],
        ...(settings.storage ? { storagePerMillionTokenHours: "1" } : {}) },
      batch: { input: "0.8", output: "2.4", ...(settings.stack ? { cachedInput: "0.08",
        ...(settings.write ? { cacheWrites: [{ ttlMinutes: 30, price: "1.2" }] } : {}) } : {}) },
    }] },
  };
}

export const cacheInput = {
  modelId: "base", prefixTokens: 1_000, hitPercent: 75, writePercent: 25,
  ttlMinutes: 30, confirmedPrefixAndRetention: true,
} as const;
