import { catalog } from "../../src/lib/catalog/catalog";
import { describe, expect, test, vi } from "vitest";
import { extractionDrafts, storedDraftSchema, toDraftValues } from "../../src/lib/domain/intake";
import { handleIntake } from "../../src/lib/server/intake-handler";
import { validateExtraction } from "../../src/lib/server/intake-prompt";
import { getModel } from "../../src/lib/catalog/queries";
import { decimal } from "../../src/lib/engine/decimal";
import { extractionModel, maxInputTokens, maxCompletionTokens, groqProvider, ProviderFailure, reservationMicros } from "../../src/lib/server/intake-provider";
import { POST } from "../../src/app/api/workloads/route";

const line = {
  providerId: "openai", modelId: "openai.gpt-6.3-astra", monthlyRequests: 40_000,
  averageInputTokens: 1200, averageOutputTokens: 350, task: "chat", quality: null,
  repeatedPrefixPercent: null, batchEligiblePercent: null, unresolvedModel: null,
  inferences: [{ field: "task", reason: "Support assistant indicates chat." }],
};
const extraction = { workloads: [line], warnings: [] };
const content = JSON.stringify(extraction);
const request = (input: unknown = { description: "Support assistant with 40,000 monthly requests." }) =>
  new Request("https://tokenwise.invalid/api/intake", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
  });

describe("extraction boundary", () => {
  test("keeps nulls and inference provenance for single and multiple workload drafts", () => {
    expect(validateExtraction(content)).toEqual(extraction);
    const multiple = validateExtraction(JSON.stringify({ workloads: [line, line], warnings: [] }));
    let id = 0;
    const drafts = extractionDrafts(multiple, () => String(++id));
    expect(drafts).toHaveLength(2);
    expect(drafts[0]).toMatchObject({ id: "1", reviewed: false, provenance: { task: "inferred", monthlyRequests: "provided" } });
    expect(toDraftValues(drafts[0]).batchEligiblePercent).toBeUndefined();
    expect(storedDraftSchema.safeParse({ version: 2, drafts }).success).toBe(false);
  });

  test.each([
    { extra: true }, { modelId: "missing" }, { providerId: "anthropic" }, { monthlyRequests: -1 },
    { averageInputTokens: 12.5 }, { task: "other" }, { quality: "best" },
    { inferences: [{ field: "quality", reason: "Unknown." }] },
  ])("rejects invalid draft %j", (patch) => {
    expect(() => validateExtraction(JSON.stringify({ workloads: [{ ...line, ...patch }], warnings: [] }))).toThrow();
  });

  test("rejects malformed and excessive output", () => {
    expect(() => validateExtraction("{")).toThrow();
    expect(() => validateExtraction(JSON.stringify({ workloads: Array(9).fill(line), warnings: [] }))).toThrow();
  });
});

function configured() {
  const provider = vi.fn(async () => ({ content, chargeMicros: 22 }));
  const reserve = vi.fn<(id: string, hash: string, amount: number) => Promise<"reserved" | "rate-limited" | "budget-exhausted" | "duplicate">>()
    .mockResolvedValue("reserved");
  const settle = vi.fn(async () => undefined);
  return { provider, fingerprint: "hashed", ledger: { reserve, settle } };
}

test("reserves the full model envelope before provider use and settles reported cost", async () => {
  const config = configured();
  expect(reservationMicros).toBe(23_020);
  const response = await handleIntake(request(), () => config);
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(extraction);
  const [id] = config.ledger.reserve.mock.calls[0];
  expect(config.ledger.reserve).toHaveBeenCalledWith(id, "hashed", 23_020);
  expect(config.ledger.reserve.mock.invocationCallOrder[0]).toBeLessThan(config.provider.mock.invocationCallOrder[0]);
  expect(config.ledger.settle).toHaveBeenCalledWith(id, 22);
});

test.each(["rate-limited", "budget-exhausted", "duplicate"] as const)("denies paid calls after %s", async (state) => {
  const config = configured();
  config.ledger.reserve.mockResolvedValue(state);
  const reply = await handleIntake(request(), () => config);
  expect(reply.status).toBe(state === "duplicate" ? 503 : 429);
  expect(config.provider).not.toHaveBeenCalled();
});

test("rejects oversized or unavailable requests before calling the provider", async () => {
  const config = configured();
  expect((await handleIntake(request({ description: "a".repeat(9000) }), () => config)).status).toBe(413);
  expect((await handleIntake(request({ description: "a".repeat(4001) }), () => config)).status).toBe(413);
  expect((await handleIntake(request(), () => null)).status).toBe(503);
  config.ledger.reserve.mockRejectedValue(new Error("private ledger error"));
  const result = await handleIntake(request(), () => config);
  expect(result.status).toBe(503);
  expect(await result.text()).not.toContain("private ledger");
  expect(config.provider).not.toHaveBeenCalled();
});

test("a provider timeout preserves the reservation and returns a safe error", async () => {
  const config = configured();
  config.provider.mockRejectedValue(new ProviderFailure("provider-timeout"));
  const reply = await handleIntake(request(), () => config);
  expect(reply.status).toBe(504);
  expect(config.ledger.settle).not.toHaveBeenCalled();
});

test("invalid extraction can settle known usage but ambiguous usage stays reserved", async () => {
  const config = configured();
  config.provider.mockResolvedValueOnce({ content: "{", chargeMicros: 3 });
  expect((await handleIntake(request(), () => config)).status).toBe(502);
  expect(config.ledger.settle).toHaveBeenCalledTimes(1);
  const ambiguous = { ...config, provider: async () => ({ content, chargeMicros: null }) };
  expect((await handleIntake(request(), () => ambiguous)).status).toBe(200);
  expect(config.ledger.settle).toHaveBeenCalledTimes(1);
});

test("Groq adapter sends strict schema and bounds and uses total completion usage", async () => {
  const send = vi.fn<typeof fetch>().mockResolvedValue(Response.json({
    model: "openai/gpt-oss-20b", choices: [{ finish_reason: "stop", message: { content } }],
    usage: { prompt_tokens: 100, completion_tokens: 20, total_tokens: 120 },
  }));
  expect(await groqProvider("test-placeholder", send)("draft")).toEqual({ content, chargeMicros: 25 });
  const [, init] = send.mock.calls[0];
  expect(JSON.parse(String(init?.body))).toMatchObject({
    max_completion_tokens: 2048, stream: false, response_format: { json_schema: { strict: true } },
  });
  send.mockResolvedValueOnce(new Response("private provider text", { status: 500 }));
  await expect(groqProvider("test-placeholder", send)("draft")).rejects.toMatchObject({ code: "provider-failure" });
  send.mockImplementationOnce(async (_url, options) => await new Promise((_resolve, reject) => {
    options?.signal?.addEventListener("abort", () => reject(options.signal?.reason), { once: true });
    setTimeout(() => reject(new Error("test deadline")), 50);
  }));
  await expect(groqProvider("test-placeholder", send, 5)("draft")).rejects.toMatchObject({ code: "provider-timeout" });
});

test("server handoff validates catalog ownership and preserves conditional engine output", async () => {
  const { inferences: _, unresolvedModel: __, ...workload } = line;
  void _; void __;
  const handoff = { version: 1, catalogVersion: catalog.version, optionsByWorkloadId: {},
    workloads: [{ ...workload, id: "draft-1", quality: "good-enough", repeatedPrefixPercent: 0, batchEligiblePercent: 0 }] };
  const result = await POST(request(handoff));
  expect(result.status).toBe(200);
  expect(await result.json()).toMatchObject({ version: 1, analysis: { schemaVersion: "2", status: "conditional" } });
  expect((await POST(request({ ...handoff, catalogVersion: "obsolete" }))).status).toBe(422);
  expect((await POST(request({ ...handoff, totals: 42 }))).status).toBe(422);
});

test("the hard intake reservation covers the audited uncached extraction prices", () => {
  const model = getModel("groq.openai.gpt-oss-20b")!;
  expect(model.apiId).toBe(extractionModel);
  expect(model.capabilities.context).toBe(maxInputTokens);
  const price = model.pricing;
  if (price.mode !== "flat") throw new Error("The extraction budget requires fixed standard rates");
  const [{ input, output }] = price.bands;
  const worst = decimal(input).mul(decimal(maxInputTokens)).add(decimal(output).mul(decimal(maxCompletionTokens)));
  expect(reservationMicros).toBe(Math.ceil(Number(worst.toString())));
  expect(reservationMicros).toBe(23_020);
});
