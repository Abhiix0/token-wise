import { catalog } from "../../catalog/catalog";
import { listActiveProviders } from "../../catalog/queries";
import { analysisResultSchema } from "../../domain/analysis";
import { withoutPrivateNotes } from "../../domain/analysis-snapshot";
import { createHandoffSchema } from "../../domain/handoff";
import { publicReportSchema } from "../../domain/public-report";
import { analyzeWorkloads } from "../../engine/analyze";
import { routingShares } from "../../results/presentation";
import { getModel } from "../../catalog/queries";

export const reportHandoff = createHandoffSchema(catalog.version, getModel);

export function projectReport(reviewed: ReturnType<typeof reportHandoff.parse>) {
  const redacted = withoutPrivateNotes(reviewed.optionsByWorkloadId);
  const workloads = reviewed.workloads.map((line, index) => ({ ...line, id: String(index + 1) }));
  const options = Object.fromEntries(reviewed.workloads.flatMap(({ id }, index) =>
    Object.hasOwn(redacted, id) ? [[workloads[index].id, redacted[id]]] : []));
  const analysis = analysisResultSchema.parse(analyzeWorkloads(workloads, catalog, options));
  if (analysis.status === "invalid-input") return null;
  const byId = new Map(analysis.workloads.map((line) => [line.workloadId, line]));
  const ids = new Set<string>();
  const refs = new Set<string>();
  const providerNames = new Map(listActiveProviders().map(({ id, name }) => [id, name]));

  const lines = workloads.map((workload) => {
    const line = byId.get(workload.id)!;
    const { baseline, selected } = line;
    const alternatives = line.alternatives.map((item) => {
      ids.add(item.modelId);
      for (const ref of [...item.pricingSourceIds, ...item.quality.sources]) refs.add(ref);
      return {
        modelId: item.modelId, provisional: item.provisional, monthlyCost: item.monthlyCost,
        monthlySavings: item.monthlySavings, rates: item.rates, tier: item.quality.tier,
        pricingSourceIds: item.pricingSourceIds, qualitySourceIds: item.quality.sources,
      };
    });
    ids.add(workload.modelId);
    selected?.modelIds.forEach((id) => ids.add(id));
    const sourceIds = [...new Set([...(baseline?.sourceIds ?? []), ...(selected?.sourceIds ?? [])])];
    sourceIds.forEach((id) => refs.add(id));
    return {
      id: workload.id, modelId: workload.modelId, task: workload.task, monthlyRequests: workload.monthlyRequests,
      averageInputTokens: workload.averageInputTokens, averageOutputTokens: workload.averageOutputTokens,
      quality: workload.quality, status: line.status, savingsStatus: line.savingsStatus,
      baseline: baseline && { basis: baseline.basis, monthlyCost: baseline.monthlyCost },
      selected: selected && { monthlyCost: selected.monthlyCost, monthlySavings: selected.monthlySavings,
        modelIds: selected.modelIds, levers: selected.levers, provisional: selected.provisional,
        routing: selected.levers.includes("routing") ? routingShares(selected) : [] },
      alternatives, sourceIds,
    };
  });

  const report = publicReportSchema.parse({
    version: 1, analysisVersion: analysis.schemaVersion, catalogVersion: catalog.version,
    status: analysis.status, savingsStatus: analysis.savingsStatus, totals: analysis.totals,
    partial: analysis.partialTotals, waterfall: analysis.waterfall,
    meterline: analysis.meterline && { monthly: analysis.meterline.monthly, annual: analysis.meterline.annual },
    workloads: lines,
    models: Object.fromEntries(catalog.models.filter(({ id }) => ids.has(id)).map(({ id, name, provider, checkedAt }) =>
      [id, { name, provider: providerNames.get(provider) ?? provider, checkedAt }])),
    sources: Object.fromEntries(catalog.sources.filter(({ id }) => refs.has(id)).map(({ id, title, url, checkedAt }) =>
      [id, { title, url, checkedAt }])),
  });
  return { report, analysis };
}
