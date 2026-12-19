import type { Model } from "../catalog/types";
import type { AnalysisInput, CacheInput, Cohort } from "../domain/analysis-input";
import type { Workload } from "../domain/workload";
import { standardRow } from "./baseline";
import type { CostRow } from "./baseline";
import { charge, decimal, fraction, sum, zero } from "./decimal";
import type { Decimal } from "./decimal";
import { failure } from "./errors";
import type { RateBand } from "./pricing";

export function batchRate(model: Model, band: RateBand, batch: NonNullable<AnalysisInput["batch"]>) {
  if (model.batch.status !== "supported" || !band.batch)
    return failure("batch-unavailable", "The model has no verified batch rate.", "unsupported-pricing");
  if (model.batch.windowHours === null || model.batch.windowHours > batch.maxDelayHours)
    return failure("batch-window", "The published batch window does not meet the stated delay tolerance.");
  return band.batch;
}

export function priceRow(model: Model, cohort: Cohort, requests: Decimal, band: RateBand, workload: Workload,
  options: { batch?: AnalysisInput["batch"]; cache?: CacheInput }) {
  const row: CostRow = standardRow(model, cohort, requests, band);
  if (options.batch) {
    const batch = batchRate(model, band, options.batch);
    if ("status" in batch) return batch;
    row.mode = "batch";
    row.inputRate = batch.input;
    row.outputRate = batch.output;
    row.inputCost = charge(decimal(row.inputTokens), batch.input).toString();
    row.outputCost = charge(decimal(row.outputTokens), batch.output).toString();
    row.sourceIds = [...row.sourceIds, ...model.batch.sources];
  }
  const cache = options.cache;
  if (!cache) return row;
  if (model.caching.status !== "supported" || !band.cache)
    return failure("cache-unavailable", "The model has no verified cache rates.", "unsupported-pricing");
  if (model.caching.ratePrecision === "display-rounded")
    return failure("cache-rate-precision", "Verify the effective billed cache rate before estimating savings.", "unsupported-pricing");
  if (model.caching.writeBilling === "unknown")
    return failure("cache-write-unknown", "The cache creation billing rule must be verified before estimating savings.", "unsupported-pricing");
  if (cache.prefixTokens < (model.caching.minimumPrefix ?? 0)
    || decimal(cache.prefixTokens).compare(decimal(cohort.inputTokens).mul(fraction(workload.repeatedPrefixPercent))) > 0) {
    return failure("cache-prefix", "The confirmed cache prefix must meet the provider minimum and fit within the repeated portion of each request.");
  }
  const hit = fraction(cache.hitPercent);
  const write = fraction(cache.writePercent);
  if (hit.add(write).compare(decimal(1)) > 0)
    return failure("cache-allocation", "Cache read and write shares must not exceed 100% of the eligible prefix.", "invalid-input");
  if (options.batch && (model.batch.status !== "supported" || model.batch.cacheCompatibility !== "supported"))
    return failure("cache-batch", "Combined cache and batch pricing is not verified for these requests.", "unsupported-pricing");

  const cacheReadRate = options.batch ? band.batch?.cachedInput : band.cache.read;
  if (cacheReadRate === undefined)
    return failure("cache-batch-rate", "The combined cached-input rate is missing.", "unsupported-pricing");
  const writes = options.batch ? band.batch?.cacheWrites : band.cache.writes;
  let cacheWriteRate = row.inputRate;
  if (model.caching.writeBilling === "priced") {
    const tier = writes?.find(({ ttlMinutes }) => ttlMinutes === cache.ttlMinutes);
    if (!tier) return failure("cache-ttl", "Choose a verified cache write lifetime for this rate.");
    cacheWriteRate = tier.price;
  }
  const prefix = requests.mul(decimal(cache.prefixTokens));
  const reads = prefix.mul(hit);
  const writesVolume = prefix.mul(write);
  const ordinary = decimal(row.inputTokens).sub(reads).sub(writesVolume);
  const amount = sum([charge(ordinary, row.inputRate), charge(reads, cacheReadRate), charge(writesVolume, cacheWriteRate)]);

  return {
    ...row, cacheEligibleTokens: prefix.toString(), uncachedTokens: ordinary.toString(),
    cacheReadTokens: reads.toString(), cacheWriteTokens: writesVolume.toString(),
    cacheReadRate, cacheWriteRate, cacheTtlMinutes: cache.ttlMinutes,
    inputCost: amount.toString(), sourceIds: [...row.sourceIds, ...model.caching.sources],
  };
}

export function cacheStorage(model: Model, profile: CacheInput, usedRates: RateBand[], batched: boolean) {
  const rates = [...new Set(usedRates.map((band) =>
    batched ? band.batch?.storagePerMillionTokenHours : band.cache?.storagePerMillionTokenHours))];
  if (rates.length !== 1) return failure("storage-rate", "A shared cache storage price cannot be resolved across the applicable bands.");
  const rate = rates[0];
  if (rate === undefined) return profile.storageTokenHours === undefined ? null
    : failure("storage-rate", "Storage usage was provided but no applicable storage rate is verified.", "unsupported-pricing");
  if (profile.storageTokenHours === undefined || decimal(profile.storageTokenHours).compare(zero) <= 0)
    return failure("storage-usage", "Supply positive monthly stored token-hours for this cache.");
  return {
    modelId: model.id, tokenHours: profile.storageTokenHours, rate,
    cost: charge(decimal(profile.storageTokenHours), rate).toString(),
  };
}
