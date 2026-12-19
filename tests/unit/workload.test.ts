import { expect, test } from "vitest";
import { getModel } from "../../src/lib/catalog/queries";
import { createWorkloadsSchema, workloadLimits, workloadSchema } from "../../src/lib/domain/workload";

const workloadsSchema = createWorkloadsSchema(getModel);
const workload = {
  id: "example",
  providerId: "openai",
  modelId: "openai.gpt-6.3-astra",
  monthlyRequests: 500,
  averageInputTokens: 100,
  averageOutputTokens: 25,
  task: "chat",
  quality: "good-enough",
  repeatedPrefixPercent: 0,
  batchEligiblePercent: 100,
};

test("validates bounded workloads including fractional percentages", () => {
  expect(workloadsSchema.parse([{ ...workload, repeatedPrefixPercent: 12.5 }])[0].repeatedPrefixPercent).toBe(12.5);
});

test("rejects unknown and mismatched models", () => {
  expect(workloadsSchema.safeParse([{ ...workload, modelId: "unknown" }]).success).toBe(false);
  expect(workloadsSchema.safeParse([{ ...workload, providerId: "anthropic" }]).success).toBe(false);
});

test.each([-1, 101, Infinity, NaN, "12", null])("rejects invalid percentage %s", (value) => {
  expect(workloadSchema.safeParse({ ...workload, repeatedPrefixPercent: value }).success).toBe(false);
  expect(workloadSchema.safeParse({ ...workload, batchEligiblePercent: value }).success).toBe(false);
});

test.each([-1, 2.5, NaN, Infinity, "0", null, workloadLimits.requests + 1])("rejects invalid count %s without coercion", (value) => {
  for (const field of ["monthlyRequests", "averageInputTokens", "averageOutputTokens"]) {
    expect(workloadSchema.safeParse({ ...workload, [field]: value }).success).toBe(false);
  }
});

test("requires measurable volume across the set and unique workload identifiers", () => {
  expect(workloadsSchema.safeParse([{ ...workload, monthlyRequests: 0 }]).success).toBe(false);
  expect(workloadsSchema.safeParse([{ ...workload, id: "idle", monthlyRequests: 0 }, workload]).success).toBe(true);
  expect(workloadsSchema.safeParse([{ ...workload, averageInputTokens: 0, averageOutputTokens: 0 }]).success).toBe(false);
  expect(workloadsSchema.safeParse([workload, workload]).success).toBe(false);
});

test("checks published output and combined context limits", () => {
  expect(workloadsSchema.safeParse([{ ...workload, averageOutputTokens: 128001 }]).success).toBe(false);
  expect(workloadsSchema.safeParse([{ ...workload, averageInputTokens: 923000, averageOutputTokens: 128000 }]).success).toBe(false);
  expect(workloadsSchema.safeParse([{ ...workload, averageInputTokens: 922000, averageOutputTokens: 128000 }]).success).toBe(true);
});
