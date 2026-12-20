import { createHmac } from "node:crypto";
import { isIP } from "node:net";
import { z } from "zod";

const reservation = z.enum(["reserved", "duplicate", "rate-limited", "budget-exhausted", "budget-boundary"]);
export type IntakeLedger = {
  reserve(id: string, ipHash: string, micros: number): Promise<z.infer<typeof reservation>>;
  settle(id: string, micros: number): Promise<void>;
};

export function ingressFingerprint(request: { headers: Pick<Headers, "get"> }, key: string) {
  // The ingress must overwrite this header. A standalone origin cannot authenticate it.
  if (process.env.VERCEL !== "1" || (process.env.VERCEL_ENV && process.env.VERCEL_ENV !== "production")) return null;
  const address = request.headers.get("x-vercel-forwarded-for")?.trim().toLowerCase();
  if (!address || address.includes("%") || !isIP(address)) return null;
  const canonical = isIP(address) === 6 ? new URL(`http://[${address}]`).hostname : address;
  return createHmac("sha256", key).update(canonical).digest("hex");
}

export function supabaseLedger(project: string, key: string): IntakeLedger {
  const url = `https://${project}.supabase.co/rest/v1/rpc/`;
  async function rpc(name: string, args: Record<string, string | number>): Promise<unknown> {
    const response = await fetch(url + name, {
      method: "POST", redirect: "error", cache: "no-store", signal: AbortSignal.timeout(3000),
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify(args),
    });
    if (!response.ok) throw new Error("Ledger unavailable");
    return response.json();
  }
  return {
    async reserve(id, ipHash, micros) {
      return reservation.parse(await rpc("reserve_intake", { attempt: id, ip_hash: ipHash, amount: micros }));
    },
    async settle(id, micros) {
      if (await rpc("settle_intake", { attempt: id, amount: micros }) !== true)
        throw new Error("Settlement unavailable");
    },
  };
}
