import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { notFound } from "next/navigation";
import { ShareButton } from "@/components/report/share-button";
import { Ripple } from "@/components/visuals/ripple";
import { annualSavings, dollars, example, optimized, reduction } from "@/lib/fixtures/example";

export const metadata = { title: "Example cost report", robots: { index: false } };
export const dynamicParams = false;
export function generateStaticParams() { return [{ id: example.id }]; }

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  if ((await params).id !== example.id) notFound();

  return (
    <div className="screen">
      <Ripple placement="report"/>
      <article className="shell">
        <p className="eyebrow report-id">LLM cost report · Report #example · Illustrative USD</p>
        <div className="report-hero">
          <div>
            <h1 className="screen-heading">A {reduction}% reduction in example LLM spend.</h1>
            <p className="lede">An illustrative breakdown of monthly costs and potential optimization opportunities.</p>
          </div>
          <div>
            <p className="eyebrow">Estimated annual savings</p>
            <p className="savings-amount">{dollars(annualSavings)}</p>
            <ShareButton/>
          </div>
        </div>
        <section className="comparison panel" aria-label="Monthly cost comparison">
          <div><h2>Cost comparison</h2><span>Illustrative current and optimized spend</span></div>
          <div><strong>{dollars(example.current)}</strong><span>Current / mo</span></div>
          <div><strong>{dollars(optimized)}</strong><span>Optimized / mo</span></div>
          <div><strong>{dollars(annualSavings)}</strong><span>Savings / yr</span></div>
        </section>
        <div className="report-details">
          <section>
            <h2>Recommended changes</h2>
            {example.changes.filter(({ amount }) => amount > 0).map(({ label, amount }) => (
              <div className="workload-card rec-line" key={label}><span>{label}</span><strong>−{dollars(amount * 12)} / yr</strong></div>
            ))}
          </section>
          <section>
            <h2>Workload overview</h2>
            <dl className="chart-list">
              <div><dt>Total workloads</dt><dd>{example.changes.filter(({ workload }) => workload).length}</dd></div>
              <div><dt>Requests / month</dt><dd>{example.requests.toLocaleString("en-US")}</dd></div>
              <div><dt>Average input tokens</dt><dd>{example.inputTokens.toLocaleString("en-US")}</dd></div>
              <div><dt>Average output tokens</dt><dd>{example.outputTokens.toLocaleString("en-US")}</dd></div>
            </dl>
          </section>
        </div>
        <div className="lower report-disclosures">
          <details><summary>Methodology</summary><p>Monthly savings are the current example spend minus the optimized example spend. Annual savings multiply that difference by twelve.</p></details>
          <details><summary>Model details</summary><p>Production model details will include checked pricing and quality evidence. The example uses illustrative figures.</p></details>
          <details><summary>Assumptions</summary><p>Monthly traffic and spend are held constant across the year. The usage figures and savings are illustrative.</p></details>
        </div>
        <div className="actions report-actions"><Link className="button" href="/optimizer">Analyze Your Own Workload <ArrowUpRight size={18} aria-hidden="true"/></Link></div>
      </article>
    </div>
  );
}
