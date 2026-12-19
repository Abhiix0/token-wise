import type { AnalysisSnapshot } from "@/lib/domain/analysis-snapshot";
import type { WorkloadResult } from "@/lib/domain/analysis";
import { leverNames, routingShares, savingsKnown, sourcesFor, tokenRate, usd } from "@/lib/results/presentation";
import type { ResultCatalog } from "./result-catalog";
import { Meterline } from "./meterline";
import { Waterfall } from "./waterfall";

const tasks = {
  chat: "Chat", extraction: "Classification or extraction", summarization: "Summarization",
  code: "Code generation", rag: "Retrieval and Q&A", agentic: "Agentic or multi-step",
};
const quality = {
  "must-stay-frontier": "Must stay frontier", "good-enough": "Good enough", "cheapest-that-works": "Cheapest that works",
};
const basis = {
  observed: "Observed token spend supplied by you",
  standard: "Confirmed standard pricing",
  "assumed-standard": "Published list price estimate",
};
const capabilities = { vision: "Vision", tools: "Tools", structuredOutput: "Structured output" };
const capability = (value: boolean | null) => value === true ? "Supported" : value === false ? "Unsupported" : "Unverified";

type Analysis = AnalysisSnapshot["analysis"];
export function evidenceSources(analysis: Analysis, catalog: ResultCatalog, ids: string[]) {
  return sourcesFor(ids, catalog.sources, analysis.catalogVersion ?? "", catalog.version);
}

export function EvidenceLinks({ ids, analysis, catalog }: {
  ids: string[]; analysis: Analysis; catalog: ResultCatalog;
}) {
  const { found, missing } = evidenceSources(analysis, catalog, ids);
  return <>
    {found.length > 0 && <ul className="result-notes">{found.map((source) =>
      <li key={source.id}><a href={source.url}>{source.title}</a> <span className="helper">· checked {source.checkedAt}</span></li>)}</ul>}
    {missing && <p className="result-notice">Some evidence records are unavailable in this catalog snapshot.</p>}
  </>;
}

function rateCondition(condition: WorkloadResult["alternatives"][number]["rates"][number]["condition"]) {
  if (condition.kind === "schedule") return condition.period === "peak" ? "Peak schedule" : "Off-peak schedule";
  if (condition.kind === "input-at-most") return `Up to ${condition.tokens.toLocaleString("en-US")} input tokens`;
  if (condition.kind === "input-over") return `Over ${condition.tokens.toLocaleString("en-US")} input tokens`;
  return "Standard list pricing";
}

export function WorkloadRecommendations({ snapshot, catalog }: { snapshot: AnalysisSnapshot; catalog: ResultCatalog }) {
  const { analysis, reviewed } = snapshot;
  const byId = new Map(analysis.workloads.map((line) => [line.workloadId, line]));
  const modelLabel = (id: string) => {
    const model = Object.hasOwn(catalog.models, id) ? catalog.models[id] : undefined;
    return model ? `${model.provider} · ${model.name}` : `${id} (catalog entry unavailable)`;
  };

  return <section className="lower" aria-labelledby="recommendations-heading">
    <h2 id="recommendations-heading">Recommended changes</h2>
    <div className="recommendations result-lines">
      {reviewed.workloads.map((workload) => {
        const result = byId.get(workload.id);
        if (!result) return null;
        const { baseline, selected, alternatives } = result;
        const options = Object.hasOwn(reviewed.optionsByWorkloadId, workload.id) ? reviewed.optionsByWorkloadId[workload.id] : undefined;
        const routing = selected?.levers.includes("routing") ? routingShares(selected) : [];
        const otherRouting = !routing.length && options?.routing
          ? result.scenarios.find((scenario) => scenario.levers.includes("routing")) : undefined;
        const known = selected && savingsKnown(result.savingsStatus, selected.monthlySavings);
        const changes = selected?.levers.map((lever) => leverNames[lever]) ?? [];
        const reason = result.problems[0]?.message;
        const explanation = selected?.levers.map((lever) => {
          switch (lever) {
            case "replacement": return "The selected model met the available task-quality, capability and pricing checks and lowered estimated plan cost.";
            case "cache": return "The cheaper plan accounts for the supplied repeated prefix, cache reads, writes and applicable storage.";
            case "batch": return "The supplied delay-tolerant share uses applicable batch prices.";
            case "routing": return options?.routing?.basis === "confirmed"
              ? "The current model handles difficult requests and the cheaper candidate handles the easier share you marked as validated."
              : "The current model handles difficult requests and the cheaper candidate handles the hypothetical easier share.";
            case "grouped": return "The engine evaluated these changes together where savings interact.";
            case "commitment": return "Review the remaining eligible spend in the separate hypothetical commercial scenario.";
          }
        }).join(" ");

        return <article className="panel result-line" key={workload.id}>
          <header className="result-line-heading">
            <div><p className="eyebrow">{tasks[workload.task]} · {workload.monthlyRequests.toLocaleString("en-US")} requests / month</p>
              <h3>{modelLabel(workload.modelId)}</h3></div>
            <span className="result-value">{known ? `${usd(selected.monthlySavings)} / mo savings` : "Savings unquantified"}</span>
          </header>
          <dl className="result-metrics">
            <div><dt>Current spend</dt><dd>{baseline ? usd(baseline.monthlyCost) + " / mo" : "Unavailable"}</dd></div>
            <div><dt>Selected provider spend</dt><dd>{selected ? `${usd(selected.monthlyCost)} / mo` : "Unavailable"}</dd></div>
            <div><dt>Quality requirement</dt><dd>{quality[workload.quality]}</dd></div>
          </dl>
          {baseline && <p className="helper">{basis[baseline.basis]} · model checked {catalog.models[baseline.modelId]?.checkedAt ?? "date unavailable"}</p>}
          <p><strong>{changes.length ? changes.join(" + ") : known ? "Keep the current model" : "No verified change"}</strong></p>
          <p>{reason ?? (explanation || (selected ? "The engine selected no provider change with the current evidence and inputs."
            : "This workload needs more information before a provider plan can be evaluated."))}</p>
          {selected?.provisional && <p className="result-notice">This plan is conditional on the assumptions below. Validate quality on representative requests before changing models.</p>}
          {routing.length > 0
            ? <ul className="result-notes">{routing.map(({ modelId, share }) =>
              <li key={modelId}>{share ?? "Share unavailable"} · {modelLabel(modelId)} {modelId === workload.modelId ? "(retained)" : "(candidate)"}</li>)}</ul>
            : selected && changes.length > 0 && <p className="helper">Selected model · {selected.modelIds.map(modelLabel).join(", ")}</p>}
          {otherRouting && <details>
            <summary>Evaluated routing option</summary>
            <p>{options?.routing?.basis === "confirmed" ? "You marked this split as validated." : "This split is hypothetical."}
              {" "}{usd(otherRouting.monthlyCost)} / mo with {usd(otherRouting.monthlySavings)} estimated monthly savings.
              The provider waterfall reflects the selected plan above.</p>
            <ul className="result-notes">{routingShares(otherRouting).map(({ modelId, share }) =>
              <li key={modelId}>{share ?? "Share unavailable"} · {modelLabel(modelId)} {modelId === workload.modelId ? "(retained)" : "(candidate)"}</li>)}</ul>
          </details>}
          {result.scheduleEstimates.length > 0 && <ul className="result-notes">{result.scheduleEstimates.map(({ period, monthlyCost }) =>
            <li key={period}>{period === "peak" ? "All peak" : "All off-peak"} estimate · {usd(monthlyCost)} per month</li>)}</ul>}
          {baseline && selected && result.waterfall.length > 0 &&
            <Waterfall compact current={baseline.monthlyCost} optimized={selected.monthlyCost} steps={result.waterfall}/>}
          <details>
            <summary>Workload assumptions and pricing evidence</summary>
            <ul className="result-notes">{[...new Set([...result.assumptions, ...(baseline?.assumptions ?? []),
              ...(baseline?.limitations ?? []), ...(selected?.assumptions ?? [])])].map((note) => <li key={note}>{note}</li>)}</ul>
            <EvidenceLinks ids={[...(baseline?.sourceIds ?? []), ...(selected?.sourceIds ?? [])]} analysis={analysis} catalog={catalog}/>
          </details>
          {(result.opportunities.length > 0 || result.rejected.length > 0 || result.decisions.some(({ reason }) => reason)) && <details>
            <summary>Other opportunities and eligibility limits</summary>
            <ul className="result-notes">{[...result.opportunities, ...result.rejected].map(({ lever, reason }, index) =>
              <li key={index}><strong>{leverNames[lever]}</strong> · {reason.message}</li>)}
              {result.decisions.filter(({ reason }) => reason).map(({ modelId, reason }) =>
                <li key={modelId}>{modelLabel(modelId)} · {reason?.message}</li>)}</ul>
          </details>}
          {!analysis.meterline && result.meterline && <Meterline estimate={result.meterline} compact/>}
          <div className="alternatives">
            <h4>Standalone model comparisons</h4>
            {alternatives.length < 3 && <p className="helper">Fewer than three lower-cost alternatives met the available pricing, capability and task-quality checks.</p>}
            {alternatives.slice(0, 3).map((alternative) => <details key={alternative.modelId} className="alternative">
              <summary><strong>{modelLabel(alternative.modelId)}</strong> <span>{usd(alternative.monthlyCost)} / mo</span></summary>
              <p>{usd(alternative.monthlySavings)} estimated monthly savings at standalone pricing. Task quality tier <strong>{alternative.quality.tier}</strong>.
                {alternative.provisional && " This comparison is conditional."}</p>
              <ul className="result-notes">{alternative.rates.map((rate, index) => <li key={index}>{rateCondition(rate.condition)} · {tokenRate(rate.inputRate)} input and {tokenRate(rate.outputRate)} output per million tokens.</li>)}</ul>
              <p>{alternative.quality.evidence === "published-evaluation" ? "Published evaluation" : "Documented use case"} · {alternative.quality.rationale} {alternative.quality.limitations}</p>
              <p>{alternative.migration} Validate on representative {tasks[workload.task].toLowerCase()} requests before switching.</p>
              {alternative.capabilityDifferences.length > 0 && <ul className="result-notes">{alternative.capabilityDifferences.map(({ capability: key, current, candidate }) =>
                <li key={key}>{capabilities[key]} · current {capability(current).toLowerCase()}, candidate {capability(candidate).toLowerCase()}</li>)}</ul>}
              <ul className="result-notes">{[...alternative.assumptions, ...alternative.limitations].map((note, index) => <li key={index}>{note}</li>)}</ul>
              <EvidenceLinks ids={[...alternative.pricingSourceIds, ...alternative.quality.sources]} analysis={analysis} catalog={catalog}/>
            </details>)}
          </div>
        </article>;
      })}
    </div>
  </section>;
}
