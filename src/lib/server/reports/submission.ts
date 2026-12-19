import { randomBytes } from "node:crypto";
import { z } from "zod";
import { reportIntent } from "../../domain/public-report";
import { conversionState } from "../../results/presentation";
import { BodyTooLarge, readJson } from "../request-body";
import { deliverReport } from "./email";
import { projectReport, reportHandoff } from "./project-report";
import { recordDigest, reportFingerprint, reportOrigin, reportStore, reportUrl } from "./store";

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

const headers = { "Cache-Control": "no-store" };
function fail(status: number, message: string) { return Response.json({ message }, { status, headers }); }
const unavailable = () => fail(503, "Report storage is temporarily unavailable. Your analysis is still available in this tab.");

export async function handleReport(request: Request, resend = false) {
  let body: unknown;
  try { body = await readJson(request, resend ? 1024 : 67_584); }
  catch (error) { return fail(error instanceof BodyTooLarge ? 413 : 400, "Supply a valid report request."); }

  const origin = reportOrigin();
  const store = reportStore();
  if (!origin || !store) return unavailable();
  if (request.headers.get("origin") !== origin) return fail(403, "Submit from the configured TokenWise site.");
  const fingerprint = reportFingerprint(request);
  if (!fingerprint) return unavailable();

  if (resend) {
    const input = retry.safeParse(body);
    if (!input.success) return fail(422, "This delivery request is invalid.");
    return Response.json(await deliverReport(store, input.data.attempt, fingerprint, origin), { headers });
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
    const reservation = await store.reserve(attempt, fingerprint, digest);
    if (reservation === "limited") return fail(429, "Too many report requests. Wait and try again.");
    if (reservation === "conflict") return fail(409, "This submission was already used. Open a new save form.");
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
