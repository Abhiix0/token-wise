import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Ripple } from "@/components/visuals/ripple";
import { Waterfall } from "@/components/results/waterfall";
import { annualSavings, dollars, example, monthlySavings, optimized, reduction } from "@/lib/fixtures/example";

export const metadata = { title: "Analysis results", robots: { index: false } };

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ example?: string | string[] }> }) {
  if ((await searchParams).example !== "1") {
    return (
      <section className="shell screen">
        <p className="eyebrow">Analysis results</p>
        <h1 className="screen-heading">No analysis yet.</h1>
        <div className="empty">
          <p>Open the optimizer to explore workload setup, or view an illustrative analysis.</p>
          <div className="actions"><Link className="button" href="/optimizer">Analyze Workload</Link><Link className="text-action" href="/results?example=1">Explore Example <ArrowRight size={18} aria-hidden="true"/></Link></div>
        </div>
      </section>
    );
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
            <Waterfall/>
            <section className="recommendations">
              <h2>Recommended changes</h2>
              {example.changes.map((change) => change.workload && (
                <details className="workload-card" key={change.label}>
                  <summary>{change.workload} <span>−{dollars(change.amount)} / mo</span></summary>
                  <p><strong>{change.label}.</strong> {change.rationale}</p>
                  <p>Top-three comparison: price, quality tier, and trade-offs will appear with verified catalog data.</p>
                </details>
              ))}
            </section>
          </div>
        </div>
        <section className="lower">
          <details><summary>Optimization assumptions</summary><p>Savings are illustrative sequential deltas. Annual savings assume twelve identical months. Routing and committed capacity contribute $0 in this example.</p></details>
          <details><summary>Pricing and benchmark sources</summary><p>Source links will accompany production model comparisons. The example uses illustrative figures.</p></details>
          <div className="panel lower"><h2>Explore savings with Meterline</h2><p className="helper">This example illustrates where a consultation option could appear for substantial savings. Meterline is fictional and requests are unavailable in this preview.</p></div>
        </section>
      </div>
    </div>
  );
}
