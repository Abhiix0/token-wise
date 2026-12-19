"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useMemo, useSyncExternalStore } from "react";
import { Ripple } from "@/components/visuals/ripple";
import { parseSnapshot } from "@/lib/domain/analysis-snapshot";
import { analysisIsTemporary, clearAnalysis, readAnalysis, subscribeAnalysis } from "@/lib/results/session";
import { conversionState, percentage, savingsKnown, usd } from "@/lib/results/presentation";
import type { AnalysisResult } from "@/lib/domain/analysis";
import { Meterline } from "./meterline";
import { Waterfall } from "./waterfall";
import { EvidenceLinks, WorkloadRecommendations } from "./workload-recommendations";
import type { ResultCatalog } from "./result-catalog";

const statuses = {
  complete: "Complete estimate", conditional: "Conditional estimate", "insufficient-information": "More information needed",
  "unsupported-pricing": "Pricing unavailable", "invalid-input": "Invalid analysis",
};
const analyzedDate = new Intl.DateTimeFormat("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });

function Conversion({ analysis }: { analysis: AnalysisResult }) {
  const { kind, intent, hypotheticalCrossing } = conversionState(analysis);
  const copy = {
    high: ["Explore savings with Meterline", "A workload at this scale may benefit from further routing or committed-capacity evaluation."],
    low: ["A modest savings opportunity", "The estimated provider savings are below $50 per month."],
    ordinary: ["Keep this analysis", "Review the assumptions and rerun the analysis when your workload changes."],
    efficient: ["No additional verified savings were identified under these assumptions.", "Revisit the estimate when pricing, eligibility or usage changes."],
    unknown: ["Refine your estimate", "Complete the missing workload information or confirm the relevant pricing and optimization assumptions."],
  };
  const label = { consultation: "Request a Meterline consultation", "price-drop": "Tell me when prices drop for my stack",
    "save-report": "Save report", refine: "Edit workloads" };
  return <section className="panel lower result-conversion" data-intent={intent}>
    <h2>{copy[kind][0]}</h2><p>{copy[kind][1]}</p>
    {hypotheticalCrossing && <p className="result-notice">Only the separate hypothetical Meterline scenario exceeds $1,000 per month.</p>}
    {intent === "refine" ? <Link className="button" href="/optimizer">{label[intent]}</Link> :
      <><button className="button" type="button" disabled aria-describedby="conversion-availability">{label[intent]}</button>
        <p className="helper" id="conversion-availability">{intent === "consultation"
          ? "Meterline is fictional. Consultation requests are unavailable." : "This action is unavailable in the current release."}</p></>}
  </section>;
}

export function LiveResults({ catalog }: { catalog: ResultCatalog }) {
  const raw = useSyncExternalStore<string | null | undefined>(subscribeAnalysis, readAnalysis, () => undefined);
  const snapshot = useMemo(() => typeof raw === "string" ? parseSnapshot(raw, catalog.version) : null, [raw, catalog.version]);
  if (!snapshot) return <section className="shell screen">
    <p className="eyebrow">Analysis results</p>
    <h1 className="screen-heading">{raw === undefined ? "Loading analysis…" : "No analysis yet."}</h1>
    <div className="empty">
      <p>{typeof raw === "string" ? "The saved analysis is unavailable or uses a different catalog. Run a new analysis from your drafts."
        : raw === undefined ? "Looking for an analysis in this tab." : "Open the optimizer to run a real estimate, or view an illustrative analysis."}</p>
      <div className="actions"><Link className="button" href="/optimizer">Analyze Workload</Link>
        <Link className="text-action" href="/results?example=1">Explore Example <ArrowRight size={18} aria-hidden="true"/></Link>
        {typeof raw === "string" && <button className="text-action" type="button" onClick={clearAnalysis}>Clear saved analysis</button>}</div>
    </div>
  </section>;

  const { analysis, analyzedAt, reviewed } = snapshot;
  const partial = analysis.partialTotals;
  const totals = analysis.totals ?? partial?.totals;
  const conditional = analysis.status === "conditional" || partial?.conditional;
  const known = totals && (partial
    ? savingsKnown("conditional", totals.monthlySavings) || analysis.workloads.filter((line) => line.selected)
      .every((line) => line.savingsStatus === "zero-evaluated")
    : savingsKnown(analysis.savingsStatus, totals.monthlySavings));
  const reduction = totals && !partial && known ? percentage(totals.reduction) : null;

  return <div className="screen live-results">
    <Ripple placement="results"/>
    <div className="shell">
      <div className="result-grid">
        <section>
          <p className="eyebrow">{partial ? "Partial estimate" : statuses[analysis.status]} · USD</p>
          <h1 className="results-title">{known ? (partial ? "Estimated annual savings on priced workloads" : "Estimated annual provider savings") : "Workload cost estimate"}</h1>
          {known ? <p className="savings-amount">{usd(totals.annualSavings)}<small>per year</small></p>
            : <p className="result-unavailable">Savings unquantified</p>}
          {reduction && <span className="positive-pill">{reduction} estimated reduction</span>}
          {partial && <p className="result-notice">Includes {partial.workloadCount} of {reviewed.workloads.length} workloads. These amounts cover only the priced subset.</p>}
          {conditional && <p className="result-notice">This estimate uses published rates and the workload assumptions you supplied. Actual charges and savings can differ.</p>}
          {!known && <p className="helper">Available spend figures cover the evaluated configurations. Missing information can change the estimate.</p>}
          {totals && <div className="spend">
            <div><strong>{usd(totals.baselineMonthly)}</strong><span>Current spend / mo</span></div>
            <ArrowRight size={19} aria-hidden="true"/>
            <div><strong>{usd(totals.optimizedMonthly)}</strong><span>Optimized provider spend / mo</span></div>
          </div>}
          {known && <p>{usd(totals.monthlySavings)} estimated monthly savings. Annualized over twelve comparable months.</p>}
          <p className="helper">Submitted analysis · {analyzedDate.format(new Date(analyzedAt))} UTC</p>
          {analysisIsTemporary() && <p className="result-notice">This tab could not save a reloadable copy. Keep this page open or rerun the analysis after refreshing.</p>}
          <div className="actions">
            <Link className="button" href="/optimizer">Edit workloads <ArrowRight size={18} aria-hidden="true"/></Link>
            <button className="text-action" type="button" onClick={clearAnalysis}>Clear saved analysis</button>
          </div>
        </section>
        <div>
          {analysis.totals && known ? <Waterfall current={analysis.totals.baselineMonthly} optimized={analysis.totals.optimizedMonthly} steps={analysis.waterfall}/>
            : <section className="panel"><h2>Cost breakdown</h2><p>{partial
              ? "Only a subset can be priced. See available cost breakdowns under each workload."
              : "A quantified savings waterfall requires additional pricing or workload information."}</p></section>}
          {analysis.problems.length > 0 && <ul className="result-notes">{[...new Set(analysis.problems.map(({ message }) => message))].map((message) =>
            <li key={message}>{message}</li>)}</ul>}
        </div>
      </div>
      <WorkloadRecommendations snapshot={snapshot} catalog={catalog}/>
      {analysis.meterline && <Meterline estimate={analysis.meterline}/>}
      <section className="lower" aria-labelledby="methods-heading">
        <h2 id="methods-heading">Pricing and methodology</h2>
        <p>Catalog {catalog.version} · Annual figures assume twelve months comparable to the submitted workload.</p>
        <details>
          <summary>Calculation assumptions and exclusions</summary>
          <ul className="result-notes">{[...new Set([...analysis.assumptions, ...analysis.warnings])].map((note) => <li key={note}>{note}</li>)}</ul>
        </details>
        <details>
          <summary>Pricing and benchmark sources</summary>
          <EvidenceLinks ids={[...analysis.sourceIds, ...analysis.qualitySourceIds]} analysis={analysis} catalog={catalog}/>
        </details>
      </section>
      <Conversion analysis={analysis}/>
    </div>
  </div>;
}
