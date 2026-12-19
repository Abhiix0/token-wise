import type { AnalysisInput } from "@/lib/domain/analysis-input";
import { analysisInputSchema } from "@/lib/domain/analysis-input";
import type { Workload } from "@/lib/domain/workload";

const capabilities = ["vision", "tools", "structuredOutput"] as const;

export function readAdvanced(form: FormData, workload: Workload) {
  const get = (field: string) => String(form.get(workload.id + "-" + field) ?? "").trim();
  const value: AnalysisInput = {};
  const basis = get("basis");
  if (basis === "standard") value.current = { kind: "standard" };
  if (basis === "observed") value.current = {
    kind: "observed", monthlyUsd: get("spend"), evidence: get("evidence"),
    optimizations: (["cache", "batch", "routing", "commitment"] as const).filter((key) => get("used-" + key)),
  };
  const period = get("period");
  if (get("homogeneous")) value.traffic = { kind: "homogeneous", ...(period === "peak" || period === "off-peak" ? { period } : {}) };
  else if (period) return { success: false } as const;
  if (get("reasoning")) value.outputTokensIncludeReasoning = true;
  const requiredCapabilities = capabilities.filter((key) => get(key));
  if (requiredCapabilities.length) value.requiredCapabilities = requiredCapabilities;
  if (get("meterline") !== "") value.commitment = { eligiblePercentOfRemainingSpend: Number(get("meterline")) };
  if (["prefix", "hits", "writes", "ttl", "storage"].some((key) => get(key))) {
    if (!get("cache-confirmed") || ["prefix", "hits", "writes", "ttl"].some((key) => get(key) === ""))
      return { success: false } as const;
    value.caches = [{ modelId: workload.modelId, prefixTokens: Number(get("prefix")),
      hitPercent: Number(get("hits")), writePercent: Number(get("writes")), ttlMinutes: Number(get("ttl")),
      confirmedPrefixAndRetention: true, ...(get("storage") ? { storageTokenHours: get("storage") } : {}),
    }];
    if (value.caches[0].hitPercent + value.caches[0].writePercent > 100) return { success: false } as const;
  }
  return analysisInputSchema.safeParse(value);
}

export function AdvancedOptions({ id }: { id: string }) {
  const name = (field: string) => id + "-" + field;
  return <details>
    <summary>Advanced assumptions</summary>
    <div className="field-grid">
      <label className="field">Current spend basis
        <select name={name("basis")} defaultValue="">
          <option value="">Unknown, use standard list prices</option>
          <option value="standard">Confirmed standard pricing</option>
          <option value="observed">Observed token spend</option>
        </select>
      </label>
      <label className="field">Observed monthly token spend (USD)<input name={name("spend")} inputMode="decimal"/></label>
      <label className="field">Spend evidence label<input name={name("evidence")} maxLength={500}/></label>
      <fieldset><legend>Already reflected in observed spend</legend>
        {(["cache", "batch", "routing", "commitment"] as const).map((key) =>
          <label key={key}><input name={name("used-" + key)} type="checkbox"/> {key} </label>)}
      </fieldset>
      <label><input name={name("homogeneous")} type="checkbox"/> All requests have the stated token sizes</label>
      <label className="field">Scheduled traffic period
        <select name={name("period")} defaultValue="">
          <option value="">Unknown or mixed</option><option value="peak">All peak</option><option value="off-peak">All off-peak</option>
        </select>
      </label>
      <label><input name={name("reasoning")} type="checkbox"/> Output includes billed reasoning tokens</label>
      <fieldset><legend>Required capabilities</legend>
        {capabilities.map((key, index) => <label key={key}><input name={name(key)} type="checkbox"/>
          {" "}{["Vision", "Tools", "Structured output"][index]} </label>)}
      </fieldset>
      <label className="field">Hypothetical Meterline eligible spend (%)<input name={name("meterline")} inputMode="decimal"/></label>
    </div>
    <fieldset><legend>Measured cache profile for the current model</legend>
      <label><input name={name("cache-confirmed")} type="checkbox"/> I confirmed the eligible prefix and retention</label>
      <div className="field-grid">
        {([["prefix", "Cached prefix tokens"], ["hits", "Cache reads (%)"], ["writes", "Cache writes (%)"],
          ["ttl", "Retention (minutes)"], ["storage", "Monthly storage token-hours"]] as const).map(([key, label]) =>
          <label className="field" key={key}>{label}<input name={name(key)} inputMode="decimal"/></label>)}
      </div>
    </fieldset>
    <p className="helper">Advanced assumptions apply to this submission. They are kept out of reload storage.</p>
  </details>;
}
