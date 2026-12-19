import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Ripple } from "@/components/visuals/ripple";
import { Waterfall } from "@/components/results/waterfall";
import { Meterline } from "@/components/results/meterline";
import type { PublicReportRecord } from "@/lib/domain/public-report";
import { publicSummary } from "@/lib/results/report-summary";
import { leverNames, percentage, tokenRate, usd } from "@/lib/results/presentation";
import { ShareButton } from "./share-button";

const date = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeZone: "UTC" });
const tasks = { chat: "Chat", code: "Code generation", summarization: "Summarization",
  extraction: "Classification or extraction", rag: "Retrieval and Q&A", agentic: "Agentic or multi-step" };
const qualities = { "good-enough": "Good enough", "must-stay-frontier": "Must stay frontier", "cheapest-that-works": "Cheapest that works" };
const bases = { observed: "Observed token spend", standard: "Confirmed standard pricing", "assumed-standard": "Published list price estimate" };

export function PublicReportView({ report, url }: { report: PublicReportRecord; url: string }) {
  const { payload, createdAt } = report;
  const summary = publicSummary(payload);
  const totals = payload.totals ?? payload.partial?.totals;
  const reduction = payload.totals && summary.known ? percentage(payload.totals.reduction) : null;
  const modelName = (id: string) => {
    const model = payload.models[id];
    return model ? `${model.provider} · ${model.name}` : "Model details unavailable";
  };
  const links = (ids: string[]) => <ul className="result-notes">{[...new Set(ids)].map((id) => {
    const source = payload.sources[id];
    return source ? <li key={id}><a href={source.url}>{source.title}</a> · checked {source.checkedAt}</li>
      : <li key={id}>Source record unavailable</li>;
  })}</ul>;
  return <div className="screen live-results">
    <Ripple placement="report"/>
    <article className="shell">
      <p className="eyebrow report-id">Public cost report · USD · {date.format(new Date(createdAt))}</p>
      <div className="report-hero">
        <div><h1 className="screen-heading">{summary.title}</h1><p className="lede">{summary.description}</p>
          {reduction && <span className="positive-pill">{reduction} estimated reduction</span>}</div>
        <div><p>Saved with catalog {payload.catalogVersion}.</p><ShareButton url={url}/></div>
      </div>
      {payload.partial && <p className="result-notice">{payload.partial.workloadCount} of {payload.workloads.length} workloads could be priced.</p>}
      {totals && <section className="comparison panel" aria-label="Monthly cost comparison">
        <div><strong>{usd(totals.baselineMonthly)}</strong><span>Current / mo</span></div>
        <div><strong>{usd(totals.optimizedMonthly)}</strong><span>Optimized provider / mo</span></div>
        {summary.known && <div><strong>{usd(totals.monthlySavings)}</strong><span>{payload.partial ? "Priced subset savings / mo" : "Estimated provider savings / mo"}</span></div>}
      </section>}
      {payload.totals && summary.known && <Waterfall current={payload.totals.baselineMonthly}
        optimized={payload.totals.optimizedMonthly} steps={payload.waterfall}/>}
      <section className="lower" aria-labelledby="public-workloads">
        <h2 id="public-workloads">Workload breakdown</h2>
        <div className="recommendations result-lines">{payload.workloads.map((line) => <article key={line.id} className="panel result-line">
          <p className="eyebrow">{tasks[line.task]} · {line.monthlyRequests.toLocaleString("en-US")} requests / month</p>
          <h3>{modelName(line.modelId)}</h3>
          <dl className="result-metrics">
            <div><dt>Average input / output tokens</dt><dd>{line.averageInputTokens.toLocaleString("en-US")} / {line.averageOutputTokens.toLocaleString("en-US")}</dd></div>
            <div><dt>Quality requirement</dt><dd>{qualities[line.quality]}</dd></div>
            <div><dt>Current cost / mo</dt><dd>{usd(line.baseline?.monthlyCost)}</dd></div>
            <div><dt>Selected provider cost / mo</dt><dd>{usd(line.selected?.monthlyCost)}</dd></div>
          </dl>
          {"assumptions" in line && <details><summary>Calculation assumptions and evidence</summary>
            <ul className="result-notes">
              <li>{line.assumptions.repeatedPrefixPercent}% repeated prefix · {line.assumptions.batchEligiblePercent}% batch-eligible requests</li>
              {line.assumptions.batchDelayHours !== null && <li>Maximum batch delay: {line.assumptions.batchDelayHours} hours</li>}
              <li>Output tokens include reasoning: {line.assumptions.reasoningIncluded === null ? "Unconfirmed" : line.assumptions.reasoningIncluded ? "Yes" : "No"}</li>
              {line.assumptions.requiredCapabilities.length > 0 && <li>Required capabilities: {line.assumptions.requiredCapabilities.map((capability) => capability === "structuredOutput" ? "structured output" : capability).join(", ")}</li>}
              {line.assumptions.routingBasis && <li>Routing basis: {line.assumptions.routingBasis === "confirmed" ? "Validated for this workload" : line.assumptions.routingBasis}</li>}
              {line.assumptions.cacheProfiles.map((profile, index) => <li key={index}>{modelName(profile.modelId)} cache: {profile.prefixTokens} prefix tokens, {profile.hitPercent}% reads, {profile.writePercent}% writes, {profile.ttlMinutes} minute retention{profile.storageTokenHours && `, ${profile.storageTokenHours} token-hours`}</li>)}
              {line.assumptions.pricingNotes.map((note, index) => <li key={index}>{note}</li>)}
              {line.assumptions.blockedLevers.map(({ lever, reason }, index) => <li key={index}>{leverNames[lever]}: {reason}</li>)}
            </ul>
            {line.selectedEvidence.map((evidence) => <div key={evidence.modelId}>
              <h4>{modelName(evidence.modelId)} quality evidence</h4>
              <p>{evidence.tier} · {evidence.basis === "published-evaluation" ? "Published evaluation" : "Documented use case"}</p>
              <p>{evidence.rationale} {evidence.limitations}</p><p>{evidence.migration}</p>{links(evidence.sourceIds)}
            </div>)}
          </details>}
          {line.baseline && <p className="helper">{bases[line.baseline.basis]}</p>}
          <p>{!line.baseline || !line.selected ? "Excluded from the priced subset. Provider pricing or eligibility could not be evaluated." : line.selected.levers.length ? line.selected.levers.map((lever) => leverNames[lever]).join(" + ") : "Current model retained"}</p>
          {line.selected?.provisional && <p className="result-notice">Conditional plan. Validate pricing assumptions and workload-specific quality before changing production traffic.</p>}
          {line.selected?.modelIds.length ? <p>Selected configuration · {line.selected.modelIds.map(modelName).join(", ")}</p> : null}
          {line.selected?.routing.length ? <ul className="result-notes">{line.selected.routing.map(({ modelId, share }) =>
            <li key={modelId}>{share ?? "Share unavailable"} · {modelName(modelId)}</li>)}</ul> : null}
          <details><summary>Pricing sources and standalone alternatives</summary>{links(line.sourceIds)}
            {line.alternatives.map((item) => <div className="catalog-band" key={item.modelId}>
              <h4>{modelName(item.modelId)}</h4>
              <p>{usd(item.monthlyCost)} / mo · {item.tier} task-quality tier{item.provisional ? " · conditional" : ""}</p>
              <ul className="result-notes">{item.rates.map(({ condition, inputRate, outputRate }, index) =>
                <li key={index}>{condition.kind === "schedule" ? condition.period : condition.kind === "all" ? "Standard" :
                  `${condition.kind === "input-at-most" ? "At most" : "Over"} ${condition.tokens.toLocaleString("en-US")} input tokens`} · {tokenRate(inputRate)} input / {tokenRate(outputRate)} output per million tokens</li>)}</ul>
              {links([...item.pricingSourceIds, ...item.qualitySourceIds])}
            </div>)}</details>
        </article>)}</div>
      </section>
      {payload.meterline && <Meterline estimate={{ ...payload.meterline, assumptions: ["Fictional", "Eligibility is hypothetical. Annual values assume twelve comparable months."] }}/>}
      <section className="panel lower"><h2>Methodology</h2>
        <p>Provider estimates use a fixed catalog and the supplied workload volumes. Annual figures assume twelve comparable months. Actual charges can differ.</p>
        <p>Model quality and eligibility should be checked against representative production requests.</p>
      </section>
      <div className="actions report-actions"><Link className="button" href="/optimizer">Analyze Your Own Workload <ArrowUpRight size={18} aria-hidden="true"/></Link></div>
    </article>
  </div>;
}
