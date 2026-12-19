import { z } from "zod";

export const providerIds = ["openai", "anthropic", "google", "mistral", "deepseek", "groq"] as const;
export const providerIdSchema = z.enum(providerIds);
export const taskSchema = z.enum(["chat", "extraction", "summarization", "code", "rag", "agentic"]);
export const qualityTierSchema = z.enum(["frontier", "capable", "economical"]);

const id = z.string().regex(/^[a-z0-9][a-z0-9.-]*$/);
const date = z.iso.date();
const note = z.string().trim().min(1);
const sourceIds = z.array(id).min(1);
export const decimalPriceSchema = z.string().max(48).regex(/^(0|[1-9]\d*)(\.\d+)?$/);
const tokenCount = z.number().int().positive();
const unavailable = { status: z.enum(["unsupported", "unknown"]), reason: note, sources: sourceIds };

const conditionSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("all") }),
  z.strictObject({ kind: z.literal("input-at-most"), tokens: tokenCount }),
  z.strictObject({ kind: z.literal("input-over"), tokens: tokenCount }),
  z.strictObject({ kind: z.literal("schedule"), period: z.enum(["peak", "off-peak"]) }),
]);

const ratePair = { input: decimalPriceSchema, output: decimalPriceSchema };
const cacheRates = z.strictObject({
  read: decimalPriceSchema,
  storagePerMillionTokenHours: decimalPriceSchema.optional(),
  writes: z.array(z.strictObject({ ttlMinutes: tokenCount, price: decimalPriceSchema })),
});
const rateBand = z.strictObject({
  condition: conditionSchema, ...ratePair, cache: cacheRates.optional(),
  batch: z.strictObject({ ...ratePair, cachedInput: decimalPriceSchema.optional(), cacheWrites: cacheRates.shape.writes.optional(), storagePerMillionTokenHours: decimalPriceSchema.optional() }).optional(),
});

const pricingSchema = z.discriminatedUnion("mode", [
  z.strictObject({ mode: z.literal("unknown"), reason: note, sources: sourceIds }),
  z.strictObject({
    mode: z.enum(["flat", "input-banded", "scheduled"]),
    currency: z.literal("USD"), unit: z.literal("per-million-tokens"),
    calculation: z.enum(["standard-text", "requires-request-level-input", "requires-traffic-schedule"]),
    conditions: note, sources: sourceIds, bands: z.array(rateBand).min(1),
  }),
]);

const cachingSchema = z.discriminatedUnion("status", [
  z.strictObject(unavailable),
  z.strictObject({
    status: z.literal("supported"), method: z.enum(["automatic", "explicit", "automatic-or-explicit"]),
    minimumPrefix: tokenCount.nullable(), retention: note,
    writeBilling: z.enum(["priced", "standard-input", "unknown"]),
    restrictions: note, sources: sourceIds, ratePrecision: z.literal("display-rounded").optional(),
  }),
]);

const batchSchema = z.discriminatedUnion("status", [
  z.strictObject(unavailable),
  z.strictObject({
    status: z.literal("supported"), windowHours: tokenCount.nullable(),
    cacheCompatibility: z.enum(["supported", "unsupported", "unknown"]),
    restrictions: note, sources: sourceIds,
  }),
]);

const qualitySchema = z.discriminatedUnion("tier", [
  z.strictObject({ tier: z.literal("unknown"), rationale: note }),
  z.strictObject({
    tier: qualityTierSchema, rationale: note, sources: sourceIds,
    evidence: z.enum(["published-evaluation", "documented-use-case"]), limitations: note,
  }),
]);

export const sourceSchema = z.strictObject({
  id, provider: providerIdSchema, title: note, url: z.url().refine((url) => url.startsWith("https://")),
  checkedAt: date, models: z.array(note).min(1), claims: note, limitations: note,
});

export const modelSchema = z.strictObject({
  id, provider: providerIdSchema, developer: note, apiId: note, name: note,
  availability: z.enum(["active", "preview", "deprecated", "restricted"]),
  productTier: z.enum(["flagship", "balanced", "economical", "additional"]),
  version: id, checkedAt: date,
  pricing: pricingSchema,
  capabilities: z.strictObject({
    context: tokenCount.nullable(), maxInput: tokenCount.nullable(), maxOutput: tokenCount.nullable(),
    contextKind: z.enum(["combined", "separate", "unknown"]),
    tasks: z.array(taskSchema), vision: z.boolean().nullable(), tools: z.boolean().nullable(),
    structuredOutput: z.boolean().nullable(),
    reasoningBilling: z.enum(["output-tokens", "unknown", "not-applicable"]),
    restrictions: note, sources: sourceIds,
  }),
  caching: cachingSchema, batch: batchSchema,
  quality: z.record(taskSchema, qualitySchema),
  caveats: z.array(note),
}).superRefine((model, ctx) => {
  const issue = (path: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
  if (model.pricing.mode === "unknown") {
    if (model.availability === "active") issue("pricing", "Active models require verified pricing.");
    return;
  }

  const { bands, mode, calculation } = model.pricing;
  const [first, second] = bands;
  const validBands = mode === "flat"
    ? bands.length === 1 && first.condition.kind === "all" && calculation === "standard-text"
    : mode === "scheduled"
      ? bands.length === 2 && first.condition.kind === "schedule" && first.condition.period === "peak"
        && second.condition.kind === "schedule" && second.condition.period === "off-peak" && calculation === "requires-traffic-schedule"
      : bands.length === 2 && first.condition.kind === "input-at-most" && second.condition.kind === "input-over"
        && first.condition.tokens === second.condition.tokens && calculation === "requires-request-level-input";
  if (!validBands) issue("pricing", "Rate bands must match pricing mode and cover its documented conditions.");

  for (const { cache, batch } of bands) {
    if (Boolean(cache) !== (model.caching.status === "supported"))
      issue("caching", "Cache rates require verified support for each band.");
    if (cache && model.caching.status === "supported" &&
      (cache.writes.length > 0) !== (model.caching.writeBilling === "priced"))
      issue("caching", "Cache write rates must match the declared billing method.");
    if (Boolean(batch) !== (model.batch.status === "supported"))
      issue("batch", "Batch rates require verified support for each band.");
    if ((batch?.cachedInput !== undefined || batch?.cacheWrites !== undefined || batch?.storagePerMillionTokenHours !== undefined)
      && (model.batch.status !== "supported" || model.batch.cacheCompatibility !== "supported" || !cache))
      issue("batch", "Combined rates require explicit cache compatibility.");
  }
});

export const catalogSchema = z.strictObject({
  version: id, sources: z.array(sourceSchema), models: z.array(modelSchema),
}).superRefine((catalog, ctx) => {
  const issue = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
  const sources = new Map(catalog.sources.map((source) => [source.id, source]));
  if (sources.size !== catalog.sources.length) issue(["sources"], "Source IDs must be unique.");

  const ids = new Set<string>();
  const apiIds = new Set<string>();
  catalog.models.forEach((model, index) => {
    const apiKey = `${model.provider}/${model.apiId}`;
    if (ids.has(model.id)) issue(["models", index, "id"], "Model IDs must be unique.");
    if (apiIds.has(apiKey)) issue(["models", index, "apiId"], "API IDs must be unique within a provider.");
    ids.add(model.id);
    apiIds.add(apiKey);
    if (model.version !== catalog.version) issue(["models", index, "version"], "Model version must match snapshot.");
    const qualities = Object.entries(model.quality);
    for (const [task, quality] of qualities) {
      if (quality.tier !== "unknown" && !model.capabilities.tasks.includes(taskSchema.parse(task)))
        issue(["models", index, "quality", task], "Classified tasks must be listed as supported.");
    }
    for (const ref of [
      ...model.pricing.sources, ...model.capabilities.sources, ...model.caching.sources, ...model.batch.sources,
      ...qualities.flatMap(([, quality]) => quality.tier === "unknown" ? [] : quality.sources),
    ]) {
      const source = sources.get(ref);
      if (!source || source.provider !== model.provider || !source.models.includes(model.apiId) || source.checkedAt > model.checkedAt)
        issue(["models", index], `Source ${ref} must resolve for this provider, model, and verification date.`);
    }
  });
});
