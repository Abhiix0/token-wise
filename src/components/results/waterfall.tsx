import type { WaterfallStep } from "@/lib/domain/analysis";
import { leverNames, ratioUnits, usd } from "@/lib/results/presentation";

const shortLabels = {
  replacement: "Model", routing: "Routing", cache: "Cache", batch: "Batch", grouped: "Combined", commitment: "Capacity",
};

export function Waterfall({ current, optimized, steps, illustrative = false, compact = false }: {
  current: string; optimized: string; steps: WaterfallStep[]; illustrative?: boolean; compact?: boolean;
}) {
  const bars = [
    { name: "Current", low: "0", high: current, label: usd(current), color: "var(--chart-current)" },
    ...steps.filter(({ savings }) => savings !== "0").map((step) => ({
      name: shortLabels[step.lever], low: step.after, high: step.before, label: `−${usd(step.savings)}`, color: "var(--chart-savings)",
    })),
    { name: "Optimized", low: "0", high: optimized, label: usd(optimized), color: "var(--chart-optimized)" },
  ];
  const width = 420 / bars.length;
  const y = (value: string) => 160 - (Number(ratioUnits(value, current, 5) ?? BigInt(0)) / 100_000) * 128;
  const Heading = compact ? "h3" : "h2";

  return <section className={compact ? "line-waterfall" : "panel"}>
    <Heading>{compact ? "Workload cost breakdown" : "Cost breakdown"}</Heading>
    {!compact && <p className="helper">{illustrative ? "Monthly change · illustrative USD" : "Monthly provider spend · USD"}</p>}
    {!compact && current !== "0" && steps.length > 0 && <svg className="waterfall" viewBox="0 0 420 188" aria-hidden="true">
      <path d="M5 160H415" stroke="var(--control-border)"/>
      {bars.map(({ name, low, high, label, color }, index) => {
        const center = (index + .5) * width;
        const top = y(high);
        const marker = y(index === 0 ? high : low);
        return <g key={index}>
          {index < bars.length - 1 && <path d={`M${center + width * .34} ${marker}h${width * .32}`}
            stroke="var(--control-border)" strokeDasharray="3 3"/>}
          <rect x={center - width * .34} y={top} width={width * .68} height={Math.max(0, y(low) - top)} rx="4" fill={color}/>
          <text className="waterfall-amount" x={center} y={top - 6} textAnchor="middle" fontSize={bars.length > 6 ? 9 : 11}
            fill="var(--foreground)">{label.length < 14 ? label : ""}</text>
          <text x={center} y="179" textAnchor="middle" fontSize={bars.length > 6 ? 9 : 11} fill="var(--foreground)">{name}</text>
        </g>;
      })}
    </svg>}
    {!steps.length && <p className="helper">The selected provider plan has no separately attributed cost changes.</p>}
    <details open={compact || undefined}>
      <summary>View breakdown as text</summary>
      <dl className="chart-list live-chart-list">
        <div><dt>Current monthly spend</dt><dd>{usd(current)}</dd></div>
        {steps.map((step, index) => <div key={index}>
          <dt><span>{leverNames[step.lever]}</span><small>{usd(step.before)} to {usd(step.after)}</small></dt>
          <dd>{usd(step.savings)} saved</dd>
        </div>)}
        <div><dt>Optimized monthly spend</dt><dd>{usd(optimized)}</dd></div>
      </dl>
      <p className="helper">Each step starts with the spend left by the preceding change. Interacting optimizations share one step when separate attribution would double-count savings. Individual figures are rounded for display.</p>
    </details>
  </section>;
}
