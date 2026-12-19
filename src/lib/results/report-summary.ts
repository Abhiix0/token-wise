import type { AnalysisResult } from "../domain/analysis";
import type { PublicReport } from "../domain/public-report";
import { savingsKnown, usd } from "./presentation";

type SavingsLine = Pick<AnalysisResult["workloads"][number], "baseline" | "selected" | "savingsStatus">;
type PricedLine = { [K in keyof SavingsLine]: K extends "savingsStatus" ? SavingsLine[K] : { monthlyCost: string } | null };

export function partialSavingsKnown(partial: NonNullable<AnalysisResult["partialTotals"]>, lines: PricedLine[]) {
  const priced = lines.filter(({ baseline, selected }) => baseline && selected);
  if (priced.length !== partial.workloadCount) return false;
  return savingsKnown("conditional", partial.totals.monthlySavings)
    || priced.every(({ savingsStatus }) => savingsStatus === "zero-evaluated");
}

export function publicSummary(report: PublicReport) {
  const { totals, partial, savingsStatus, status, workloads } = report;
  if (partial) {
    const known = partialSavingsKnown(partial, workloads);
    return { known, title: known ? usd(partial.totals.annualSavings) + " estimated annual savings on priced workloads" : "Partial workload estimate",
      description: `${partial.conditional ? "Conditional estimate. " : ""}${partial.workloadCount} of ${workloads.length} workloads priced. ${known ? "Annual figures assume twelve comparable months." : "Savings remain unquantified."}` };
  }
  if (!totals || !savingsKnown(savingsStatus, totals.monthlySavings))
    return { known: false, title: "Workload cost estimate", description: "Savings remain unquantified under the supplied assumptions." };
  return {
    known: true, title: usd(totals.annualSavings) + " estimated annual savings",
    description: status === "conditional" ? "Conditional provider estimate. Annual figures assume twelve comparable months."
      : "Provider savings estimate based on twelve comparable months.",
  };
}
