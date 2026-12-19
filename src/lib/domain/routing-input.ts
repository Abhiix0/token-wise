import { decimal } from "../engine/decimal";
import type { AnalysisInput } from "./analysis-input";

export function routingAllocation(current: string, candidate: string, percent: string, rationale: string, basis: string):
  NonNullable<AnalysisInput["routing"]> | null {
  if (!current || !candidate || current === candidate || !rationale.trim() ||
    (basis !== "hypothetical" && basis !== "confirmed") || !/^\d{1,3}(?:\.\d{1,4})?$/.test(percent))
    return null;
  const share = decimal(percent);
  if (share.compare(decimal(0)) <= 0 || share.compare(decimal(100)) >= 0) return null;
  return { basis, rationale: rationale.trim(), routes: [
    { modelId: current, percent: Number(decimal(100).sub(share).toString()) },
    { modelId: candidate, percent: Number(share.toString()) },
  ] };
}
