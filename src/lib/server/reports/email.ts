import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { PublicReportRecord } from "../../domain/public-report";
import { publicSummary } from "../../results/report-summary";
import { savingsKnown, usd } from "../../results/presentation";
import type { ReportStore } from "./store";

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);

export function emailContent(url: string, report: PublicReportRecord) {
  const { totals, status, partial, savingsStatus } = report.payload;
  const presentation = publicSummary(report.payload);
  // Version 1 preserves the exact provider body of claims already issued before this release.
  const summary = report.payload.version === 2 ? `${presentation.title}. ${presentation.description}` : partial ? "This is a partial estimate covering the priced workloads."
    : totals && savingsKnown(savingsStatus, totals.monthlySavings)
      ? `${status === "conditional" ? "Conditional estimate" : "Estimated provider savings"}: ${usd(totals.annualSavings)} per year.`
      : "Savings could not be quantified under the supplied assumptions.";
  const privacy = "Anyone with this public link can view the report. Your contact details are private.";
  return {
    subject: "Your TokenWise report",
    text: `Your TokenWise report is ready.\n\n${summary}\n\n${url}\n\n${privacy}`,
    html: `<h1>Your TokenWise report is ready</h1><p>${escapeHtml(summary)}</p><p><a href="${escapeHtml(url)}">Open your TokenWise report</a></p><p>${privacy}</p>`,
  };
}

export type EmailOutcome =
  | { outcome: "accepted"; message_id: string; category: null }
  | { outcome: "failed" | "ambiguous"; message_id: null; category: "rejected" | "temporary" | "timeout" | "network" };

export async function sendResend(input: { key: string; id: string; sender: string; recipient: string; url: string; report: PublicReportRecord },
  send = fetch): Promise<EmailOutcome> {
  const signal = AbortSignal.timeout(7000);
  try {
    const response = await send("https://api.resend.com/emails", {
      method: "POST", redirect: "error", cache: "no-store", signal,
      headers: { Authorization: `Bearer ${input.key}`, "Content-Type": "application/json", "Idempotency-Key": "tokenwise-report/" + input.id },
      body: JSON.stringify({ from: input.sender, to: [input.recipient], ...emailContent(input.url, input.report) }),
    });
    if (response.ok) {
      const reply = z.object({ id: z.string().min(1).max(128) }).safeParse(await response.json().catch(() => null));
      if (reply.success) return { outcome: "accepted", message_id: reply.data.id, category: null };
    } else if (response.status === 429) {
      return { outcome: "failed", message_id: null, category: "temporary" };
    } else if (response.status >= 400 && response.status < 500 && ![408, 409].includes(response.status)) {
      return { outcome: "failed", message_id: null, category: "rejected" };
    }
    return { outcome: "ambiguous", message_id: null, category: signal.aborted ? "timeout" : "temporary" };
  } catch {
    return { outcome: "ambiguous", message_id: null, category: signal.aborted ? "timeout" : "network" };
  }
}

export async function deliverReport(store: ReportStore, attempt: string, fingerprint: string, origin: string,
  env = process.env, deliver = sendResend) {
  const key = env.RESEND_API_KEY;
  const from = z.email().max(254).safeParse(env.RESEND_FROM);
  if (!key || !from.success) return { email: "unconfigured" as const, retryable: true };
  const claimId = randomUUID();
  try {
    const claim = await store.claim({ attempt_id: attempt, fingerprint, lease_id: claimId,
      canonical_origin: origin, from_address: `TokenWise <${from.data}>` });
    if (claim.state !== "claimed")
      return { email: claim.state, retryable: claim.retryable ?? (claim.state !== "accepted" && claim.state !== "none") };
    const report = await store.read(claim.publicId);
    if (!report) return { email: "ambiguous" as const, retryable: true };
    const outcome = await deliver({ key, id: claim.deliveryId, sender: claim.sender, recipient: claim.recipient, url: claim.url, report });
    await store.settle({ delivery: claim.deliveryId, claim: claimId, ...outcome });
    return { email: outcome.outcome, retryable: outcome.outcome !== "accepted" && outcome.category !== "rejected" };
  } catch {
    // A lost database acknowledgement leaves the durable lease recoverable using the same provider key.
    return { email: "ambiguous" as const, retryable: true };
  }
}
