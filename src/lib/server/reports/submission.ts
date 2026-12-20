import { randomBytes } from "node:crypto";
import { z } from "zod";
import { reportIntent } from "../../domain/public-report";
import { conversionState } from "../../results/presentation";
import { BodyTooLarge, readJson } from "../request-body";
import { deliverReport } from "./email";
import { projectReport, reportHandoff } from "./project-report";
import { recordDigest, reportAccess, reportUrl } from "./store";

const contactSchema = z.strictObject({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  company: z.string().trim().min(1).max(100).optional(), role: z.string().trim().min(1).max(100).optional(),
  spendBand: z.enum(["under-50", "50-999", "1000-4999", "5000-plus"]).optional(), consent: z.boolean(),
});
const submission = z.strictObject({
  reviewed: reportHandoff, attempt: z.uuid({ version: "v4" }), share: z.literal(true),
  intent: reportIntent, contact: contactSchema.optional(),
}).refine(({ intent, contact }) => intent === "save-report" ? !contact || !contact.consent : contact?.consent === true);
const retry = z.strictObject({ attempt: z.uuid({ version: "v4" }) });

const headers = { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" };
function fail(status: number, message: string) { return Response.json({ message }, { status, headers }); }
const unavailable = () => fail(503, "Report storage is temporarily unavailable. Your analysis is still available in this tab.");

export async function handleReport(request: Request, action: "save" | "email" | "recover" = "save") {
  let body: unknown;
  try { body = await readJson(request, action === "save" ? 67_584 : 1024); }
  catch (error) { return fail(error instanceof BodyTooLarge ? 413 : 400, "Supply a valid report request."); }

  const access = reportAccess(request.headers);
  if (access.status === "host-mismatch") return fail(403, "Submit from the configured TokenWise site.");
  if (access.status !== "enabled") return unavailable();
  const { origin, store, fingerprint } = access;
  if (request.headers.get("origin") !== origin) return fail(403, "Submit from the configured TokenWise site.");

  if (action !== "save") {
    const input = retry.safeParse(body);
    if (!input.success) return fail(422, "This recovery request is invalid.");
    if (action === "email") return Response.json(await deliverReport(store, input.data.attempt, fingerprint, origin), { headers });
    try {
      const recovered = await store.prepare(input.data.attempt, fingerprint);
      if (recovered.status === "limited") return fail(429, "Too many report requests. Wait and try again.");
      if (recovered.status !== "saved") return Response.json({ status: recovered.status }, { headers });
      const { publicId, email, retryable } = recovered;
      return Response.json({ status: "saved", receipt: { publicId, url: reportUrl(origin, publicId), email, retryable } }, { headers });
    } catch { return unavailable(); }
  }

  if (body && typeof body === "object" && "reviewed" in body && body.reviewed && typeof body.reviewed === "object" &&
    "catalogVersion" in body.reviewed && typeof body.reviewed.catalogVersion === "string" &&
    !reportHandoff.shape.catalogVersion.safeParse(body.reviewed.catalogVersion).success)
    return fail(409, "Pricing has changed. Review your workloads and run a fresh analysis before saving.");

  const parsed = submission.safeParse(body);
  if (!parsed.success) return fail(422, "Review the workloads, contact details and public-sharing acknowledgment.");
  const { reviewed, attempt, intent, contact } = parsed.data;
  try {
    const digest = recordDigest(JSON.stringify({ reviewed, intent, contact }));
    const reservation = await store.prepare(attempt, fingerprint, digest);
    if (reservation.status === "limited") return fail(429, "Too many report requests. Wait and try again.");
    if (reservation.status === "conflict") return fail(409, "This submission has different details. Reopen the form to check for an existing report.");
    if (reservation.status === "saved") {
      const { publicId, email, retryable } = reservation;
      return Response.json({ publicId, url: reportUrl(origin, publicId), email, retryable }, { headers });
    }
    if (reservation.status !== "allowed") return fail(409, "This report is still being saved. Wait briefly and reopen the form to recover it.");
    const projected = projectReport(reviewed);
    if (!projected) return fail(422, "Correct the invalid workloads or assumptions and analyze again.");
    if (intent !== "save-report" && conversionState(projected.analysis).intent !== intent)
      return fail(422, "This action is unavailable for the recalculated estimate. You can still save the report.");
    const saved = await store.save({
      attempt_id: attempt, digest, new_public_id: randomBytes(24).toString("hex"),
      intent, contact: contact ? { ...contact, recipientHash: recordDigest("recipient:" + contact.email) } : null,
      report_payload: projected.report,
    });
    if (saved.status === "conflict") return fail(409, "This submission was already used. Open a new save form.");
    if (saved.status === "limited") return fail(429, "Too many report requests. Wait and try again.");
    const delivery = saved.email === "pending"
      ? await deliverReport(store, attempt, fingerprint, origin)
      : { email: saved.email, retryable: saved.email !== "none" && saved.email !== "accepted" };
    return Response.json({ publicId: saved.publicId, url: reportUrl(origin, saved.publicId), ...delivery }, { headers });
  } catch {
    return unavailable();
  }
}
