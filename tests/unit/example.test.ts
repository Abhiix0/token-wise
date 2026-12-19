import { expect, test } from "vitest";
import { annualSavings, example, monthlySavings, optimized, reduction } from "../../src/lib/fixtures/example";

test("the illustrative report reconciles across views", () => {
  expect(example.current).toBe(2400);
  expect(optimized).toBe(960);
  expect(monthlySavings).toBe(1440);
  expect(annualSavings).toBe(17280);
  expect(reduction).toBe(60);
});
