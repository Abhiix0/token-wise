import type { AnalysisResult, Scenario } from "../domain/analysis";
import type { Source } from "../catalog/types";
import { decimal } from "../engine/decimal";

const integers = new Intl.NumberFormat("en-US");
const parts = (value: string) => {
  const [whole, fractional = ""] = value.split(".");
  return { units: BigInt(whole + fractional), places: fractional.length };
};
const power = (places: number) => BigInt(10) ** BigInt(places);

function fixed(value: bigint, places: number, minimum = 0) {
  const scale = power(places);
  let fraction = (value % scale).toString().padStart(places, "0").replace(/0+$/, "");
  fraction = fraction.padEnd(minimum, "0");
  return integers.format(value / scale) + (fraction ? "." + fraction : "");
}

export function usd(value: string | null | undefined) {
  if (value == null) return "Unavailable";
  const { units, places } = parts(value);
  if (units > BigInt(0) && units * BigInt(100) < power(places)) return "<$0.01";
  const scaled = units * BigInt(100);
  const scale = power(places);
  const cents = (scaled + scale / BigInt(2)) / scale;
  return "$" + fixed(cents, 2, cents % BigInt(100) === BigInt(0) ? 0 : 2);
}

export function tokenRate(value: string) {
  const { units, places } = parts(value);
  return "$" + fixed(units, places);
}

export function ratioUnits(numerator: string, denominator: string, places: number) {
  const a = parts(numerator);
  const b = parts(denominator);
  if (b.units === BigInt(0)) return null;
  const top = a.units * power(b.places + places);
  const bottom = b.units * power(a.places);
  return (top + bottom / BigInt(2)) / bottom;
}

export function percentage(ratio: { numerator: string; denominator: string } | null) {
  if (!ratio) return null;
  const units = ratioUnits(ratio.numerator, ratio.denominator, 2);
  if (units === null) return null;
  return units === BigInt(0) && decimal(ratio.numerator).compare(decimal(0)) > 0 ? "<0.01%" : fixed(units, 2) + "%";
}

export type ConversionIntent = "consultation" | "price-drop" | "save-report" | "refine";

export function savingsKnown(status: AnalysisResult["savingsStatus"], amount: string) {
  return status === "positive" || status === "zero-evaluated"
    || (status === "conditional" && decimal(amount).compare(decimal(0)) > 0);
}

export function conversionState(analysis: AnalysisResult): {
  kind: "high" | "low" | "ordinary" | "efficient" | "unknown";
  intent: ConversionIntent;
  hypotheticalCrossing: boolean;
} {
  const amount = analysis.totals?.providerMonthlySavings;
  if (!analysis.totals || amount === undefined || !savingsKnown(analysis.savingsStatus, amount))
    return { kind: "unknown", intent: "refine", hypotheticalCrossing: false };
  const value = decimal(amount);
  const high = value.compare(decimal(1000)) > 0;
  const hypotheticalCrossing = !high && analysis.meterline !== null
    && decimal(analysis.meterline.monthly.combinedSavings).compare(decimal(1000)) > 0;
  if (high) return { kind: "high", intent: "consultation", hypotheticalCrossing };
  if (analysis.savingsStatus === "zero-evaluated") return { kind: "efficient", intent: "price-drop", hypotheticalCrossing };
  if (value.compare(decimal(50)) < 0) return { kind: "low", intent: "price-drop", hypotheticalCrossing };
  return { kind: "ordinary", intent: "save-report", hypotheticalCrossing };
}

export function sourcesFor(ids: string[], sources: Record<string, Source>, version: string, evidenceVersion: string) {
  const entries = [...new Set(ids)].map((id) => version === evidenceVersion && Object.hasOwn(sources, id) ? sources[id] : null);
  return { found: entries.filter((source): source is Source => source !== null), missing: entries.some((source) => !source) };
}

export const leverNames = {
  replacement: "Model replacement", routing: "Mixed routing", cache: "Prompt caching", batch: "Batch processing",
  grouped: "Interacting optimizations", commitment: "Committed capacity",
};

export function routingShares(scenario: Scenario) {
  const volumes = new Map<string, ReturnType<typeof decimal>>();
  let total = decimal(0);
  for (const row of scenario.rows) {
    const requests = decimal(row.requests);
    total = total.add(requests);
    volumes.set(row.modelId, (volumes.get(row.modelId) ?? decimal(0)).add(requests));
  }
  return [...volumes].map(([modelId, volume]) => ({
    modelId, share: percentage({ numerator: volume.mul(decimal(100)).toString(), denominator: total.toString() }),
  }));
}
