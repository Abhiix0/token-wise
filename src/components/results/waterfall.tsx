import { dollars, example, optimized } from "@/lib/fixtures/example";

export function Waterfall() {
  const active = example.changes.filter(({ amount }) => amount > 0);
  const bars = [
    { label: "Current", low: 0, high: example.current, color: "var(--chart-current)" },
    ...active.map(({ amount }, index) => {
      const high = example.current - active.slice(0, index).reduce((sum, change) => sum + change.amount, 0);
      return { label: ["Model", "Caching", "Batch"][index], low: high - amount, high, color: "var(--chart-savings)" };
    }),
    { label: "Optimized", low: 0, high: optimized, color: "var(--chart-optimized)" },
  ];
  const y = (value: number) => 160 - value / example.current * 140;

  return (
    <section className="panel" aria-labelledby="waterfall-heading">
      <h2 id="waterfall-heading">Cost breakdown</h2>
      <p className="helper">Monthly change · illustrative USD</p>
      <svg className="waterfall" viewBox="0 0 420 187" aria-hidden="true">
        <path d="M5 160H415" stroke="var(--control-border)"/>
        {bars.map(({ label, low, high, color }, index) => (
          <g key={label}>
            {index < bars.length - 1 && <path d={`M${index * 84 + 71} ${y(index === 0 ? high : low)}h27`} stroke="var(--control-border)" strokeDasharray="3 3"/>}
            <rect x={index * 84 + 14} y={y(high)} width="57" height={y(low) - y(high)} rx="4" fill={color}/>
            <text x={index * 84 + 42} y={y(high) - 5} textAnchor="middle" fontSize="12" fill="var(--foreground)">
              {index === 0 || index === bars.length - 1 ? dollars(high) : `−${dollars(high - low)}`}
            </text>
            <text x={index * 84 + 42} y="179" textAnchor="middle" fontSize="11" fill="var(--foreground)">{label}</text>
          </g>
        ))}
      </svg>
      <details>
        <summary>View breakdown as text</summary>
        <dl className="chart-list">
          <div><dt>Current monthly spend</dt><dd>{dollars(example.current)}</dd></div>
          {example.changes.map(({ label, amount }) => <div key={label}><dt>{label}</dt><dd>{amount ? `−${dollars(amount)}` : dollars(0)}</dd></div>)}
          <div><dt>Optimized monthly spend</dt><dd>{dollars(optimized)}</dd></div>
        </dl>
      </details>
    </section>
  );
}
