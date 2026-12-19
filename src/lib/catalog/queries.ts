import { catalog } from "./catalog";
import { providerIds } from "./schema";
import type { Model, ProviderId, Source, Task } from "./types";

const providerNames: Record<ProviderId, string> = {
  openai: "OpenAI", anthropic: "Anthropic", google: "Google Gemini",
  mistral: "Mistral", deepseek: "DeepSeek", groq: "Groq",
};

const tierOrder: Record<Model["productTier"], number> = {
  flagship: 0, balanced: 1, economical: 2, additional: 3,
};

export function isActiveModel(model: Model) {
  return model.availability === "active" && model.pricing.mode !== "unknown";
}

export function listAvailableModels(provider: ProviderId, models: readonly Model[] = catalog.models) {
  return models.filter((model) => model.provider === provider && isActiveModel(model))
    .sort((a, b) => tierOrder[a.productTier] - tierOrder[b.productTier] || (a.id < b.id ? -1 : Number(a.id !== b.id)));
}

export function listActiveProviders() {
  return providerIds.filter((id) => listAvailableModels(id).length > 0).map((id) => ({ id, name: providerNames[id] }));
}

export function getModel(id: string) {
  return catalog.models.find((model) => model.id === id);
}

export function getModelPricing(id: string) {
  return getModel(id)?.pricing;
}

export function getTaskQuality(id: string, task: Task) {
  return getModel(id)?.quality[task];
}

export function getFeatureSupport(id: string) {
  const model = getModel(id);
  return model && { caching: model.caching, batch: model.batch };
}

export function resolveSources(ids: readonly string[]): Source[] {
  return ids.map((id) => {
    const source = catalog.sources.find((entry) => entry.id === id);
    if (!source) throw new Error(`Unknown catalog source: ${id}`);
    return source;
  });
}

export function isProviderModel(provider: ProviderId, modelId: string) {
  const model = getModel(modelId);
  return model !== undefined && model.provider === provider && isActiveModel(model);
}

export function canCombineBatchAndCache(model: Model) {
  return model.caching.status === "supported" && model.batch.status === "supported"
    && model.batch.cacheCompatibility === "supported" && model.pricing.mode !== "unknown"
    && model.pricing.bands.every(({ batch }) => batch?.cachedInput !== undefined);
}
