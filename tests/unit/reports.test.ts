import { describe, expect, it, vi } from "vitest";
import { catalog } from "../../src/lib/catalog/catalog";
import { publicIdSchema, publicReportSchema } from "../../src/lib/domain/public-report";
import { publicSummary } from "../../src/lib/results/report-summary";
import { emailContent, sendResend } from "../../src/lib/server/reports/email";
import { reportAccess, reportOrigin } from "../../src/lib/server/reports/store";
import { ingressFingerprint } from "../../src/lib/server/intake-ledger";
import { projectReport, reportHandoff } from "../../src/lib/server/reports/project-report";

const privateId = "contact@example.invalid";
const workload = {
  id: privateId, providerId: "anthropic", modelId: "anthropic.claude-opus-5-5",
  monthlyRequests: 1_000_000, averageInputTokens: 1000, averageOutputTokens: 100,
  task: "code", quality: "good-enough", repeatedPrefixPercent: 51.2, batchEligiblePercent: 40,
};
const options = {
  current: { kind: "standard" }, traffic: { kind: "homogeneous" },
  outputTokensIncludeReasoning: true, requiredCapabilities: ["vision", "structuredOutput"],
  batch: { maxDelayHours: 24 },
  caches: [{ modelId: "anthropic.claude-sonnet-5-5", prefixTokens: 512, hitPercent: 75,
    writePercent: 25, ttlMinutes: 5, confirmedPrefixAndRetention: true }],
  commitment: { eligiblePercentOfRemainingSpend: 100 },
};
const handoff = { version: 1, catalogVersion: catalog.version, workloads: [workload], optionsByWorkloadId: { [privateId]: options } };
const project = (input: unknown = handoff) => projectReport(reportHandoff.parse(input))!.report;

describe("authoritative report projection", () => {
  it("recalculates the Claude provider waterfall before freezing the report", () => {
    const report = project();
    expect(report.totals).toMatchObject({ monthlySavings: "4132.48", annualSavings: "49589.76" });
    expect(JSON.stringify(report.waterfall)).toContain("2334.4");
    expect(report.workloads[0]).toMatchObject({ id: "1", baseline: { monthlyCost: "6000" },
      selected: { monthlyCost: "1867.52" } });
  });

  it("removes untrusted identifiers and observed-bill evidence and rejects extensions", () => {
    const note = "Private Company Example payroll note contact@example.invalid";
    const report = project({ ...handoff, optionsByWorkloadId: { [privateId]: {
      ...options, current: { kind: "observed", monthlyUsd: "10000", optimizations: [], evidence: note },
    } } });
    expect(JSON.stringify(report)).not.toMatch(/contact@example\.invalid|Private Company Example|payroll note/);
    expect(publicReportSchema.safeParse({ ...report, version: 3 }).success).toBe(false);
    expect(publicReportSchema.safeParse({ ...report, email: privateId }).success).toBe(false);
  });

  it("preserves historical version one payloads and freezes version two assumptions", () => {
    const { workloads, ...current } = project();
    expect(current.version).toBe(2);
    const historical = workloads.map((line) => {
      if (!("assumptions" in line)) return line;
      const { assumptions, selectedEvidence, ...legacy } = line;
      expect(assumptions).toMatchObject({ repeatedPrefixPercent: 51.2, reasoningIncluded: true,
        cacheProfiles: [{ hitPercent: 75, writePercent: 25, ttlMinutes: 5 }] });
      expect(selectedEvidence[0]).toMatchObject({ modelId: "anthropic.claude-sonnet-5-5" });
      return legacy;
    });
    expect(publicReportSchema.parse({ ...current, version: 1, workloads: historical }).totals).toEqual(current.totals);
  });

  it("uses priced-subset savings consistently across share summaries and new email bodies", () => {
    const partial = project({ ...handoff, workloads: [workload,
      { ...workload, id: "excluded", providerId: "deepseek", modelId: "deepseek.deepseek-flash" }] });
    expect(partial.totals).toBeNull();
    const summary = publicSummary(partial);
    expect(summary).toMatchObject({ known: true, title: "$49,589.76 estimated annual savings on priced workloads" });
    expect(summary.description).toContain("1 of 2 workloads priced");
    const content = emailContent("https://example.invalid/report", { createdAt: "2026-12-19T00:00:00.000Z", payload: partial });
    expect(content.text).toContain(summary.title);
    expect(content.html).toContain("1 of 2 workloads priced");

    const unknown = { ...partial, partial: { ...partial.partial!, totals: { ...partial.partial!.totals, monthlySavings: "0", annualSavings: "0" } },
      workloads: partial.workloads.map((line) => ({ ...line, savingsStatus: "conditional" as const })) };
    expect(publicSummary(unknown)).toMatchObject({ known: false, title: "Partial workload estimate" });
  });

  it("rejects recataloging, mismatch, malformed public IDs and client-supplied totals", () => {
    for (const invalid of [
      { ...handoff, catalogVersion: "obsolete" },
      { ...handoff, totals: { annualSavings: 999999 } },
      { ...handoff, workloads: [{ ...workload, providerId: "openai" }] },
      { ...handoff, workloads: [{ ...workload, monthlyRequests: -1 }] },
    ]) expect(reportHandoff.safeParse(invalid).success).toBe(false);
    expect(publicIdSchema.safeParse("f".repeat(48)).success).toBe(true);
    expect(publicIdSchema.safeParse("example").success).toBe(false);
    expect(publicIdSchema.safeParse("F".repeat(48)).success).toBe(false);
  });
});

describe("transactional delivery", () => {
  const input = () => ({ key: "synthetic-key", id: "stable-delivery-id", sender: "TokenWise <sender@example.invalid>",
    recipient: "recipient@example.invalid", url: "https://tokenwise.example/report/link?x=1&y=2",
    report: { createdAt: "2026-12-19T00:00:00.000Z", payload: project() } });

  it("uses a stable provider key and generates escaped HTML and plain text", async () => {
    const message = input();
    const send = vi.fn<typeof fetch>().mockImplementation(async () => Response.json({ id: "synthetic-message" }));
    expect(await sendResend(message, send)).toEqual({ outcome: "accepted", message_id: "synthetic-message", category: null });
    await sendResend(message, send);
    for (const [url, init] of send.mock.calls) {
      expect(url).toBe("https://api.resend.com/emails");
      expect(new Headers(init?.headers).get("Idempotency-Key")).toBe("tokenwise-report/stable-delivery-id");
    }
    const content = emailContent(message.url, message.report);
    expect(content.text).toContain(message.url);
    expect(content.html).toContain("x=1&amp;y=2");
    expect(content.html).not.toContain(message.recipient);
  });

  it.each([[400, "failed", "rejected"], [429, "failed", "temporary"], [500, "ambiguous", "temporary"]] as const)(
    "classifies provider response %s", async (status, outcome, category) => {
      const send = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status }));
      expect(await sendResend(input(), send)).toEqual({ outcome, message_id: null, category });
    },
  );

  it("treats a lost provider response as ambiguous", async () => {
    const send = vi.fn<typeof fetch>().mockRejectedValue(new Error("connection lost"));
    expect(await sendResend(input(), send)).toEqual({ outcome: "ambiguous", message_id: null, category: "network" });
  });
});

it("fails closed on Vercel previews and untrusted standalone ingress", () => {
  const request = new Request("https://tokenwise.example/api/reports", { headers: { "x-vercel-forwarded-for": "192.0.2.1" } });
  try {
    vi.stubEnv("TOKENWISE_ORIGIN", "https://tokenwise.example");
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(reportOrigin()).toBeNull();
    expect(ingressFingerprint(request, "synthetic")).toBeNull();
    vi.stubEnv("VERCEL_ENV", "production");
    expect(reportOrigin()).toBe("https://tokenwise.example");
    expect(ingressFingerprint(request, "synthetic")).toMatch(/^[a-f0-9]{64}$/);
    vi.stubEnv("VERCEL", "");
    expect(ingressFingerprint(request, "synthetic")).toBeNull();
  } finally { vi.unstubAllEnvs(); }
});

it("normalizes a canonical root URL and requires the same trusted mutation inputs for availability", () => {
  try {
    const origin = "https://tokenwise.example";
    const headers = new Headers({ host: "tokenwise.example", "x-vercel-forwarded-for": "192.0.2.1" });
    vi.stubEnv("TOKENWISE_ORIGIN", origin + "/");
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("INTAKE_SUPABASE_PROJECT", "a".repeat(20));
    vi.stubEnv("INTAKE_SUPABASE_SECRET_KEY", "sb_secret_synthetic");
    vi.stubEnv("REPORTS_IP_SECRET", "a".repeat(32));
    expect(reportAccess(headers)).toMatchObject({ status: "enabled", origin });
    expect(reportAccess(new Headers({ host: "other.example" })).status).toBe("host-mismatch");
    expect(reportAccess(new Headers({ host: "tokenwise.example" })).status).toBe("fingerprint-unavailable");
    vi.stubEnv("REPORTS_IP_SECRET", "a".repeat(513));
    expect(reportAccess(headers).status).toBe("fingerprint-unavailable");
    for (const suffix of ["/results", "//", "/?x=1", "/#", "/./"]) {
      vi.stubEnv("TOKENWISE_ORIGIN", origin + suffix);
      expect(reportAccess(headers).status).toBe("origin-unavailable");
    }
  } finally { vi.unstubAllEnvs(); }
});
