import type { AnalysisResult } from "@/lib/domain/analysis";
import { usd } from "@/lib/results/presentation";

export function Meterline({ estimate, compact = false }: { estimate: NonNullable<AnalysisResult["meterline"]>; compact?: boolean }) {
  const { monthly, annual } = estimate;
  const values = [
    ["Original monthly spend", monthly.baseline], ["Provider-optimized monthly spend", monthly.providerOptimized],
    ["Eligible remaining monthly spend", monthly.eligibleRemaining], ["Additional monthly discount", monthly.discount],
    ["Hypothetical final monthly spend", monthly.afterDiscount], ["Combined annual savings", annual.combinedSavings],
  ];
  const Heading = compact ? "h4" : "h2";
  return <section className={compact ? "lower" : "panel lower"}>
    <Heading>Hypothetical Meterline scenario</Heading>
    <p>Fictional commercial scenario. A flat 20% discount applies to the eligible share of remaining provider-optimized spend.</p>
    <dl className="result-metrics">{values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{usd(value)}</dd></div>)}</dl>
    <p className="helper">{estimate.assumptions[1]}</p>
  </section>;
}
