import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Ripple } from "@/components/visuals/ripple";
import { catalog } from "@/lib/catalog/catalog";
import { listActiveProviders } from "@/lib/catalog/queries";
import { waterfallStep } from "@/lib/engine/reconciliation";
import { decimal } from "@/lib/engine/decimal";
import { reportOrigin, reportStore } from "@/lib/server/reports/store";
import { LiveResults } from "@/components/results/live-results";
import { Waterfall } from "@/components/results/waterfall";
import { annualSavings, dollars, example, monthlySavings, optimized, reduction } from "@/lib/fixtures/example";

export const metadata = { title: "Analysis results", robots: { index: false, follow: false } };

function illustratedWaterfall() {
  let current = decimal(example.current);
  const levers = ["replacement", "cache", "batch", "routing", "commitment"] as const;
  const steps = example.changes.map(({ amount }, index) => {
    const after = current.sub(decimal(amount));
    const step = waterfallStep(levers[index], current.toString(), after.toString());
    current = after;
    return step;
  });

  return steps;
}

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ example?: string | string[] }> }) {
  if ((await searchParams).example !== "1") {
    const providers = new Map(listActiveProviders().map(({ id, name }) => [id, name]));
    const reportsEnabled = Boolean(reportOrigin() && reportStore() && (process.env.REPORTS_IP_SECRET?.length ?? 0) >= 32);
    return <LiveResults reportsEnabled={reportsEnabled} catalog={{
      version: catalog.version,
      models: Object.fromEntries(catalog.models.map(({ id, name, provider, checkedAt }) =>
        [id, { name, provider: providers.get(provider) ?? provider, checkedAt }])),
      sources: Object.fromEntries(catalog.sources.map((source) => [source.id, source])),
    }}/>;
  }


  return (
    <div className="screen">
      <Ripple placement="results"/>
      <div className="shell">
        <div className="result-grid">
          <section>
            <p className="eyebrow">Illustrative example · USD</p>
            <h1 className="results-title">Estimated annual savings</h1>
            <p className="savings-amount">{dollars(annualSavings)}<small> per year</small></p>
            <span className="positive-pill">{reduction}% estimated reduction</span>
            <div className="spend">
              <div><strong>{dollars(example.current)}</strong><span>Current spend / mo</span></div>
              <ArrowRight size={19} aria-hidden="true"/>
              <div><strong>{dollars(optimized)}</strong><span>Optimized spend / mo</span></div>
            </div>
            <p className="helper">{dollars(monthlySavings)} estimated monthly savings in this example.</p>
            <div className="actions report-actions">
              <button type="button" className="button" disabled aria-describedby="save-status">Save report</button>
              <Link className="button secondary" href="/report/example">Open shareable example <ArrowUpRight size={17} aria-hidden="true"/></Link>
            </div>
            <p id="save-status" className="helper">Saving personal reports is unavailable in this preview.</p>
          </section>
          <div>
            <Waterfall current={String(example.current)} optimized={String(optimized)} steps={illustratedWaterfall()} illustrative/>
            <section className="recommendations">
              <h2>Recommended changes</h2>
              {example.changes.map((change) => change.workload && (
                <details className="workload-card" key={change.label}>
                  <summary>{change.workload} <span>−{dollars(change.amount)} / mo</span></summary>
                  <p><strong>{change.label}.</strong> {change.rationale}</p>
                  <p>Live results show ranked model comparisons and task-quality evidence.</p>
                </details>
              ))}
            </section>
          </div>
        </div>
        <section className="lower">
          <details><summary>Optimization assumptions</summary><p>Savings are illustrative sequential deltas. Annual savings assume twelve identical months. Routing and committed capacity contribute $0 in this example.</p></details>
          <details><summary>Pricing and benchmark sources</summary><p>Live results cite pricing and quality evidence. The example uses illustrative figures.</p></details>
          <div className="panel lower"><h2>Explore savings with Meterline</h2><p className="helper">This example illustrates where a consultation option could appear for substantial savings. Meterline is fictional and requests are unavailable in this preview.</p></div>
        </section>
      </div>
    </div>
  );
}
