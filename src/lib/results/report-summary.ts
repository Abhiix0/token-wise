import type { PublicReport } from "../domain/public-report";
import { savingsKnown, usd } from "./presentation";

export function publicSummary(report: PublicReport) {
  const { totals, partial, savingsStatus, status } = report;
  if (partial) return { known: false, title: "Partial workload estimate", description: "Pricing covers only the workloads with available cost information." };
  if (!totals || !savingsKnown(savingsStatus, totals.monthlySavings))
    return { known: false, title: "Workload cost estimate", description: "Savings remain unquantified under the supplied assumptions." };
  return {
    known: true, title: usd(totals.annualSavings) + " estimated annual savings",
    description: status === "conditional" ? "Conditional provider estimate. Annual figures assume twelve comparable months."
      : "Provider savings estimate based on twelve comparable months.",
  };
}
