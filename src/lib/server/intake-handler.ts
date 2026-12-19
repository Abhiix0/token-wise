import { randomUUID } from "node:crypto";
import { z } from "zod";
import { descriptionLimit } from "../domain/intake";
import { readJson, BodyTooLarge } from "./request-body";
import { validateExtraction } from "./intake-prompt";
import { groqProvider, ProviderFailure, reservationMicros } from "./intake-provider";
import type { ExtractionProvider } from "./intake-provider";
import { ingressFingerprint, supabaseLedger } from "./intake-ledger";
import type { IntakeLedger } from "./intake-ledger";

type Configuration = { provider: ExtractionProvider; ledger: IntakeLedger; fingerprint: string };
const inputSchema = z.strictObject({ description: z.string().trim().min(1).max(descriptionLimit) });
const errors = {
  "invalid-input": [400, "Enter a workload description."],
  "input-too-large": [413, "Shorten your description and try again."],
  "ai-unavailable": [503, "AI extraction is unavailable. Continue with manual entry."],
  "rate-limited": [429, "The extraction rate limit was reached. Wait or continue manually."],
  "budget-exhausted": [429, "The daily extraction budget was reached. Continue manually."],
  "budget-boundary": [503, "Extraction is briefly paused at the UTC budget rollover. Continue manually or try again shortly."],
  "provider-timeout": [504, "Extraction timed out. Try again or continue manually."],
  "provider-failure": [502, "The extraction provider is unavailable. Continue manually."],
  "provider-output": [502, "The extraction could not be validated. Review your description or continue manually."],
} as const;
function errorResponse(code: keyof typeof errors) {
  const [status, message] = errors[code];
  return Response.json({ code, message }, { status, headers: { "Cache-Control": "no-store" } });
}

export function configureIntake(request: Request): Configuration | null {
  const { GROQ_API_KEY, INTAKE_SUPABASE_PROJECT, INTAKE_SUPABASE_SECRET_KEY, INTAKE_IP_SECRET } = process.env;
  if (!GROQ_API_KEY || !INTAKE_SUPABASE_PROJECT || !/^[a-z0-9]{20}$/.test(INTAKE_SUPABASE_PROJECT)
      || !INTAKE_SUPABASE_SECRET_KEY?.startsWith("sb_secret_") || !INTAKE_IP_SECRET || INTAKE_IP_SECRET.length < 32)
    return null;
  const fingerprint = ingressFingerprint(request, INTAKE_IP_SECRET);
  if (!fingerprint) return null;
  return { fingerprint, ledger: supabaseLedger(INTAKE_SUPABASE_PROJECT, INTAKE_SUPABASE_SECRET_KEY),
    provider: groqProvider(GROQ_API_KEY) };
}

export async function handleIntake(request: Request, configure = configureIntake) {
  let body: unknown;
  try { body = await readJson(request, 8192); }
  catch (error) { return errorResponse(error instanceof BodyTooLarge ? "input-too-large" : "invalid-input"); }
  const input = inputSchema.safeParse(body);
  if (!input.success) return errorResponse(input.error.issues.some(({ code }) => code === "too_big") ? "input-too-large" : "invalid-input");
  const config = configure(request);
  if (!config) return errorResponse("ai-unavailable");
  const attempt = randomUUID();
  try {
    const state = await config.ledger.reserve(attempt, config.fingerprint, reservationMicros);
    if (state !== "reserved") return errorResponse(state === "duplicate" ? "ai-unavailable" : state);
  } catch {
    return errorResponse("ai-unavailable");
  }
  let reply;
  try { reply = await config.provider(input.data.description); }
  catch (error) { return errorResponse(error instanceof ProviderFailure ? error.code : "provider-failure"); }

  if (reply.chargeMicros !== null) {
    try { await config.ledger.settle(attempt, reply.chargeMicros); }
    catch { /* A failed settlement preserves the full reservation. */ }
  }
  try {
    if (reply.content === null) return errorResponse("provider-output");
    return Response.json(validateExtraction(reply.content), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return errorResponse("provider-output");
  }
}
