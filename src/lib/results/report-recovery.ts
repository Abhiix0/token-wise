import { z } from "zod";
import { reportReceipt, type ReportIntent } from "../domain/public-report";

const record = z.strictObject({
  version: z.literal(1), analysis: z.string().max(180), attempt: z.uuid({ version: "v4" }),
  receipt: reportReceipt.optional(),
});
export type ReportRecovery = z.infer<typeof record>;
const key = (intent: ReportIntent) => "tokenwise.report-recovery.v1." + intent;

export function readRecovery(storage: Storage, intent: ReportIntent, analysis: string) {
  try {
    const parsed = record.safeParse(JSON.parse(storage.getItem(key(intent)) ?? "null"));
    return parsed.success && parsed.data.analysis === analysis ? parsed.data : null;
  } catch { return null; }
}

export function writeRecovery(storage: Storage, intent: ReportIntent, value: ReportRecovery | null) {
  try {
    if (value) storage.setItem(key(intent), JSON.stringify(record.parse(value)));
    else storage.removeItem(key(intent));
  } catch { /* The current dialog still works when session storage is unavailable. */ }
}
