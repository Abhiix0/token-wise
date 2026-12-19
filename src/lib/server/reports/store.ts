import { createHmac } from "node:crypto";
import { z } from "zod";
import { deliveryState, publicIdSchema, publicReportRecord } from "../../domain/public-report";
import { ingressFingerprint } from "../intake-ledger";

const stamp = z.string().min(32).max(512);
export function reportOrigin() {
  if (process.env.VERCEL === "1" && process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production") return null;
  try {
    const url = new URL(process.env.TOKENWISE_ORIGIN ?? "");
    if (url.origin !== process.env.TOKENWISE_ORIGIN ||
      !(url.protocol === "https:" || (url.protocol === "http:" && url.hostname === "127.0.0.1"))) return null;
    return url.origin;
  } catch { return null; }
}

export function reportUrl(origin: string, publicId: string) {
  return new URL("/report/" + publicIdSchema.parse(publicId), origin).href;
}

function localRpc() {
  if (process.env.VERCEL === "1" || !reportOrigin()?.startsWith("http://127.0.0.1:")) return null;
  const value = process.env.REPORTS_LOCAL_RPC_ORIGIN;
  return /^http:\/\/127\.0\.0\.1:\d{2,5}$/.test(value ?? "") ? value : null;
}

export function reportFingerprint(request: Request) {
  const secret = stamp.safeParse(process.env.REPORTS_IP_SECRET);
  if (!secret.success) return null;
  if (localRpc()) return createHmac("sha256", secret.data).update("local-loopback").digest("hex");
  return ingressFingerprint(request, secret.data);
}

export function recordDigest(value: string) {
  return createHmac("sha256", stamp.parse(process.env.REPORTS_IP_SECRET)).update(value).digest("hex");
}

const saveReply = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("saved"), publicId: publicIdSchema, email: deliveryState }),
  z.strictObject({ status: z.literal("limited") }),
  z.strictObject({ status: z.literal("conflict") }),
]);
const prepareReply = z.union([
  saveReply.options[0].extend({ retryable: z.boolean() }),
  z.strictObject({ status: z.enum(["allowed", "pending", "missing", "conflict", "limited"]) }),
]);
const claimReply = z.union([
  z.strictObject({ state: z.literal("claimed"), deliveryId: z.uuid(), publicId: publicIdSchema,
    recipient: z.email(), sender: z.string().max(320), url: z.url() }),
  z.strictObject({ state: deliveryState, retryable: z.boolean().optional() }),
]);

export function reportStore(send = fetch) {
  const project = process.env.INTAKE_SUPABASE_PROJECT;
  const key = process.env.INTAKE_SUPABASE_SECRET_KEY;
  const hosted = project && /^[a-z0-9]{20}$/.test(project) && key?.startsWith("sb_secret_")
    ? `https://${project}.supabase.co/rest/v1` : null;
  const local = localRpc();
  const url = hosted ?? local;
  const authorization = !hosted && local ? process.env.REPORTS_LOCAL_RPC_JWT : undefined;
  if (!url || (!hosted && !authorization)) return null;

  async function rpc(name: string, parameters: object) {
    const reply = await send(url + "/rpc/" + name, {
      method: "POST", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(4500),
      headers: { "Content-Type": "application/json",
        ...(hosted && key ? { apikey: key } : { Authorization: `Bearer ${authorization}` }) },
      body: JSON.stringify(parameters),
    });
    if (!reply.ok) throw new Error("Reports backend unavailable");
    return reply.json() as Promise<unknown>;
  }

  return {
    async prepare(attempt: string, fingerprint: string, digest?: string) {
      return prepareReply.parse(await rpc("prepare_tokenwise_report", { attempt_id: attempt, fingerprint, digest }));
    },
    async save(args: { attempt_id: string; digest: string; new_public_id: string;
      intent: string; contact: object | null; report_payload: object }) {
      return saveReply.parse(await rpc("save_tokenwise_report", args));
    },
    async read(publicId: string) {
      return publicReportRecord.nullable().parse(await rpc("read_tokenwise_report", { public_key: publicId }));
    },
    async claim(args: { attempt_id: string; fingerprint: string; lease_id: string; canonical_origin: string; from_address: string }) {
      return claimReply.parse(await rpc("claim_tokenwise_email", args));
    },
    async settle(args: { delivery: string; claim: string; outcome: string; message_id: string | null; category: string | null }) {
      if (await rpc("settle_tokenwise_email", args) !== true) throw new Error("Email settlement unavailable");
    },
  };
}

export type ReportStore = NonNullable<ReturnType<typeof reportStore>>;
