import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, BarChart3, Cpu, Database, Layers3, Repeat2 } from "lucide-react";
import { Ripple } from "@/components/visuals/ripple";
import { dollars, example, optimized, providers, reduction } from "@/lib/fixtures/example";
import { faq } from "@/lib/fixtures/faq";

const opportunities = [
  { label: "Model selection", detail: "Compare candidates against the task and quality you require.", icon: Cpu },
  { label: "Prompt caching", detail: "Estimate the impact of reusing eligible input prefixes.", icon: Database },
  { label: "Batch processing", detail: "Evaluate asynchronous pricing for requests that can wait.", icon: Layers3 },
  { label: "Smarter routing", detail: "Explore sending straightforward requests to smaller models.", icon: Repeat2 },
];

export default function LandingPage() {
  return (
    <>
      <section className="shell hero">
        <div className="hero-copy">
          <div className="hero-eyebrow"><span className="pill">Free tool</span><span>For builders using LLM APIs</span></div>
          <h1>Find the hidden<br className="hero-break"/> cost in your <em>AI stack.</em></h1>
          <p className="lede">Analyze your LLM workload, discover cheaper models, and estimate savings through smarter routing, caching, and batch processing.</p>
          <div className="actions">
            <Link className="button" href="/optimizer">Analyze My Workload <ArrowUpRight size={20} aria-hidden="true"/></Link>
            <Link className="text-action" href="/results?example=1">Explore Example <ArrowRight size={18} aria-hidden="true"/></Link>
          </div>
        </div>
        <figure className="hero-visual">
          <Ripple placement="hero"/>
          <figcaption className="eyebrow">Illustrative example · USD</figcaption>
          <div className="hero-card hero-current">
            <div>Current monthly cost <BarChart3 size={21} aria-hidden="true"/></div>
            <strong>{dollars(example.current)}</strong>
          </div>
          <span className="hero-reduction"><ArrowDown size={17} aria-hidden="true"/>{reduction}% lower in this example</span>
          <svg className="hero-arrow" viewBox="0 0 140 55" aria-hidden="true" fill="none"><path d="M3 16C45 -7 95 4 132 48m-18-4 19 6-3-20" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
          <div className="hero-card hero-optimized"><div>Optimized monthly cost</div><strong>{dollars(optimized)}</strong></div>
        </figure>
      </section>
      <section id="models" className="shell provider-strip" aria-labelledby="models-heading">
        <h2 id="models-heading">Planned provider<br/> coverage</h2>
        <ul>{providers.map((provider) => <li key={provider}>{provider}{provider === "Hosted open-weight models" && <small>Groq proposed</small>}</li>)}</ul>
      </section>
      <section className="shell editorial-section" id="how-it-works">
        <div><p className="eyebrow">From workload to estimate</p><h2>How TokenWise works</h2></div>
        <ol className="steps">
          <li><strong>Describe your workload</strong><p>Start with request volumes, token counts, and the work your models do.</p></li>
          <li><strong>Review the inputs</strong><p>Check the model, quality requirement, and how much traffic could use caching or batching.</p></li>
          <li><strong>Compare the options</strong><p>The planned analysis will show estimated changes to monthly spend and the assumptions behind them.</p></li>
        </ol>
      </section>
      <section className="shell editorial-section">
        <div><p className="eyebrow">Optimization opportunities</p><h2>Find where spend can change.</h2></div>
        <ul className="opportunities">{opportunities.map(({ label, detail, icon: Icon }) => <li key={label}><Icon size={21} aria-hidden="true"/><div><strong>{label}</strong><p>{detail}</p></div></li>)}</ul>
      </section>
      <section className="shell editorial-section" id="pricing">
        <div><p className="eyebrow">Pricing data</p><h2>See what goes into the estimate.</h2></div>
        <div><p>Production comparisons will reference official provider prices, checked dates, and public quality evidence. Estimates will show which rates and assumptions apply to each workload.</p><Link className="text-action" href="/report/example">Read the example report <ArrowRight size={18} aria-hidden="true"/></Link></div>
      </section>
      <section className="shell editorial-section" id="faq">
        <div><h2>Frequently asked questions</h2></div>
        <div>{faq.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div>
      </section>
      <section className="shell final-cta"><h2>Start with your workload.</h2><Link className="button" href="/optimizer">Analyze My Workload <ArrowUpRight size={20} aria-hidden="true"/></Link></section>
    </>
  );
}
