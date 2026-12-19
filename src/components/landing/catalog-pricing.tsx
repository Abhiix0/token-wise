import { catalog } from "@/lib/catalog/catalog";
import { listActiveProviders, listAvailableModels, resolveSources } from "@/lib/catalog/queries";
import type { Model } from "@/lib/catalog/types";

type KnownPricing = Exclude<Model["pricing"], { mode: "unknown" }>;
type Band = KnownPricing["bands"][number];

function bandLabel(condition: Band["condition"]) {
  switch (condition.kind) {
    case "all": return "Standard text";
    case "input-at-most": return `Up to ${condition.tokens.toLocaleString("en-US")} input tokens`;
    case "input-over": return `Over ${condition.tokens.toLocaleString("en-US")} input tokens`;
    case "schedule": return condition.period === "peak" ? "Peak hours" : "Off-peak hours";
  }
}

function PriceBands({ pricing }: { pricing: KnownPricing }) {
  return pricing.bands.map(({ condition, input, output, cache, batch }) => (
    <div className="catalog-band" key={bandLabel(condition)}>
      <strong>{bandLabel(condition)}</strong>
      <dl>
        <div><dt>Standard input</dt><dd>${input}</dd></div>
        <div><dt>Standard output</dt><dd>${output}</dd></div>
        {cache && <div><dt>Cached input</dt><dd>${cache.read}</dd></div>}
        {cache?.writes.map(({ ttlMinutes, price }) =>
          <div key={ttlMinutes}><dt>Cache write ({ttlMinutes} min)</dt><dd>${price}</dd></div>
        )}
        {cache?.storagePerMillionTokenHours && <div><dt>Cache storage / 1M token-hours</dt><dd>${cache.storagePerMillionTokenHours}</dd></div>}
        {batch && <>
          <div><dt>Batch input</dt><dd>${batch.input}</dd></div>
          <div><dt>Batch output</dt><dd>${batch.output}</dd></div>
          {batch.cachedInput !== undefined && <div><dt>Batch cached input</dt><dd>${batch.cachedInput}</dd></div>}
          {batch.cacheWrites?.map(({ ttlMinutes, price }) =>
            <div key={ttlMinutes}><dt>Batch cache write ({ttlMinutes} min)</dt><dd>${price}</dd></div>
          )}
        </>}
      </dl>
    </div>
  ));
}

function ModelRates({ model }: { model: Model }) {
  const { pricing, caching, batch } = model;
  return (
    <details className="catalog-model">
      <summary>{model.name}</summary>
      <p className="helper"><span className="catalog-id">{model.apiId}</span> · Checked <time dateTime={model.checkedAt}>{model.checkedAt}</time></p>
      {pricing.mode === "unknown" ? <p>Pricing unavailable. {pricing.reason}</p> : (
        <>
          <p>{pricing.conditions}</p>
          <PriceBands pricing={pricing}/>
        </>
      )}
      <p className="helper">
        {caching.status === "supported" ? `Cache: ${caching.retention} ${caching.restrictions}` : `Cache ${caching.status}. ${caching.reason}`}
      </p>
      <p className="helper">
        {batch.status === "supported" ? `Batch: ${batch.restrictions}` : `Batch ${batch.status}. ${batch.reason}`}
      </p>
      {model.caveats.map((caveat) => <p className="helper" key={caveat}>{caveat}</p>)}
      <ul className="catalog-links">
        {resolveSources(pricing.sources).map((source) =>
          <li key={source.id}><a href={source.url}>{source.title}</a></li>
        )}
      </ul>
    </details>
  );
}

export function CatalogPricing() {
  return (
    <div>
      <p>Compare official list rates in USD per million tokens. Rates vary by request length, time of day, and processing mode.</p>
      <p className="helper">Catalog {catalog.version}</p>
      {listActiveProviders().map(({ id, name }) => (
        <details key={id}>
          <summary id={`pricing-${id}`}>{name}</summary>
          {listAvailableModels(id).map((model) => <ModelRates key={model.id} model={model}/>)}
        </details>
      ))}
    </div>
  );
}
