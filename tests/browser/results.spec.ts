import { catalog } from "../../src/lib/catalog/catalog";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { join } from "node:path";

const catalogVersion = catalog.version;
const base = {
  id: "code-example", providerId: "anthropic", modelId: "anthropic.claude-opus-5-5",
  monthlyRequests: 1_000_000, averageInputTokens: 1000, averageOutputTokens: 100, task: "code",
  quality: "good-enough", repeatedPrefixPercent: 51.2, batchEligiblePercent: 40,
};

async function seed(page: Page, workloads: object[], optionsByWorkloadId: Record<string, unknown> = {}) {
  const reviewed = { version: 1, catalogVersion, workloads, optionsByWorkloadId };
  const result = await page.request.post("/api/workloads", { data: reviewed });
  expect(result.status()).toBe(200);
  const { analysis } = await result.json();
  await page.goto("/results");
  await page.evaluate((snapshot) => sessionStorage.setItem("tokenwise.analysis.v1", JSON.stringify(snapshot)), {
    version: 1, reviewed, analyzedAt: "2026-12-19T18:00:00.000Z", analysis,
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Recommended changes" })).toBeVisible();
  return analysis;
}

const codeOptions = {
  current: { kind: "standard" }, traffic: { kind: "homogeneous" },
  outputTokensIncludeReasoning: true, requiredCapabilities: ["vision", "structuredOutput"],
  batch: { maxDelayHours: 24 },
  caches: [{ modelId: "anthropic.claude-sonnet-5-5", prefixTokens: 512, hitPercent: 75,
    writePercent: 25, ttlMinutes: 5, confirmedPrefixAndRetention: true }],
};

test("actual results reconcile provider optimization, evidence and hypothetical Meterline", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await seed(page, [base], { [base.id]: { ...codeOptions, commitment: { eligiblePercentOfRemainingSpend: 100 } } });
  await expect(page.getByText("$49,589.76", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("$1,867.52", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hypothetical Meterline scenario" })).toBeVisible();
  await expect(page.getByText("$1,494.02", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Request a Meterline consultation" })).toBeDisabled();

  const chart = page.locator(".result-grid").getByRole("heading", { name: "Cost breakdown" }).locator("..");
  await chart.getByText("View breakdown as text").click();
  await expect(chart.getByText("$6,000 to $3,000")).toBeVisible();
  await expect(chart.getByText("$3,000 to $2,334.40")).toBeVisible();
  await expect(chart.getByText("$2,334.40 to $1,867.52")).toBeVisible();
  await page.getByText("Pricing and benchmark sources").click();
  await expect(page.getByRole("link", { name: /pricing/i }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByText("$49,589.76", { exact: false }).first()).toBeVisible();
  if (process.env.TOKENWISE_P04_SCREENSHOTS)
    await page.screenshot({ path: join(process.env.TOKENWISE_P04_SCREENSHOTS, "live-results-1440.png"), fullPage: true });
});

test("conditional lower savings, alternatives and the waterfall fit on mobile and desktop", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const line = { ...base, monthlyRequests: 1000, quality: "cheapest-that-works" };
  const analysis = await seed(page, [line], { [line.id]: { outputTokensIncludeReasoning: true } });
  await expect(page.getByText("Conditional estimate", { exact: false }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Tell me when prices drop for my stack" })).toBeDisabled();
  const alternatives = page.locator(".alternative");
  expect(analysis.workloads[0].alternatives.length).toBeGreaterThan(0);
  await expect(alternatives).toHaveCount(Math.min(3, analysis.workloads[0].alternatives.length));
  await alternatives.first().locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(alternatives.first().getByText(/per million tokens/).first()).toBeVisible();
  await expect(alternatives.first().getByRole("link").first()).toBeVisible();
  for (const width of [360, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  if (process.env.TOKENWISE_P04_SCREENSHOTS) {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.screenshot({ path: join(process.env.TOKENWISE_P04_SCREENSHOTS, "live-results-360.png"), fullPage: true });
  }
});

test("partial totals identify unsupported workload lines and suppress overall reduction and conversion", async ({ page }) => {
  const analysis = await seed(page, [base, {
    ...base, id: "schedule-incomplete", providerId: "deepseek", modelId: "deepseek.deepseek-flash",
  }], { [base.id]: codeOptions });
  expect(analysis.totals).toBeNull();
  expect(analysis.partialTotals.workloadCount).toBe(1);
  await expect(page.getByText("Includes 1 of 2 workloads.", { exact: false })).toBeVisible();
  await expect(page.getByRole("heading", { name: /DeepSeek/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Refine your estimate" })).toBeVisible();
  await expect(page.getByText(/estimated reduction/)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /consultation/ })).toHaveCount(0);
});

test("evaluated zero savings and unavailable results remain distinct", async ({ page }) => {
  const idleSpend = { ...base, batchEligiblePercent: 0, repeatedPrefixPercent: 0 };
  await seed(page, [idleSpend], { [base.id]: { ...codeOptions, caches: [],
    current: { kind: "observed", monthlyUsd: "0", optimizations: [], evidence: "User supplied an observed monthly token spend." } } });
  await expect(page.getByRole("heading", { name: "No additional verified savings were identified under these assumptions." })).toBeVisible();
  await seed(page, [{ ...base, providerId: "deepseek", modelId: "deepseek.deepseek-flash" }]);
  await expect(page.getByText("Savings unquantified", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Refine your estimate" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /No additional verified savings/ })).toHaveCount(0);
});

test("reviewed results are separate from the example and corruption or clearing never shows it by default", async ({ page }) => {
  await page.goto("/results");
  await expect(page.getByRole("heading", { name: "No analysis yet." })).toBeVisible();
  await page.evaluate(() => sessionStorage.setItem("tokenwise.analysis.v1", "{malformed"));
  await page.reload();
  await expect(page.getByText(/saved analysis is unavailable/)).toBeVisible();
  await page.getByRole("button", { name: "Clear saved analysis" }).click();
  await expect(page.getByText(/saved analysis is unavailable/)).toHaveCount(0);
  await seed(page, [base], { [base.id]: codeOptions });
  await page.goto("/results?example=1");
  await expect(page.getByText("Illustrative example · USD")).toBeVisible();
  await page.goto("/results");
  await expect(page.getByText("$49,589.76", { exact: false }).first()).toBeVisible();
  await page.getByRole("button", { name: "Clear saved analysis" }).click();
  await page.reload();
  await expect(page.getByRole("heading", { name: "No analysis yet." })).toBeVisible();
});

async function manualCode(page: Page) {
  await page.getByRole("button", { name: "Configure manually" }).click();
  await page.getByLabel("Provider", { exact: true }).selectOption("anthropic");
  await page.getByLabel("Model", { exact: true }).selectOption(base.modelId);
  await page.getByLabel("Monthly requests").fill("1000");
  await page.getByLabel("Average input tokens").fill("1000");
  await page.getByLabel("Average output tokens").fill("100");
  await page.getByLabel("Task type").selectOption("code");
  await page.getByLabel("Quality requirement").selectOption("good-enough");
  await page.getByLabel("Repeated input prefix (%)").fill("0");
  await page.getByLabel("Requests that can wait 24 hours (%)").fill("0");
}

test("advanced routing submits a 75/25 split and a recalculation creates a new reviewed snapshot", async ({ page }) => {
  await page.goto("/optimizer");
  await manualCode(page);
  await page.getByText("Advanced assumptions", { exact: true }).click();
  await page.getByLabel("Current spend basis").selectOption("standard");
  await page.getByLabel("All requests have the stated token sizes").check();
  await page.getByLabel("Output includes billed reasoning tokens").check();
  await page.getByLabel("Candidate model").selectOption("anthropic.claude-sonnet-5-5");
  await page.getByLabel("Easier requests sent to candidate (%)").fill("25");
  await expect(page.getByLabel("Difficult requests remaining on current model (%)")).toHaveValue("75");
  await page.getByLabel("Rationale for the split").fill("Private rationale for the easier request sample.");
  await page.getByRole("button", { name: "Analyze workload" }).click();
  await expect(page).toHaveURL(/\/results$/);
  await page.getByText("Evaluated routing option").click();
  await expect(page.getByText(/75% .*retained/)).toBeVisible();
  await expect(page.getByText(/25% .*candidate/)).toBeVisible();
  const previous = await page.evaluate(() => sessionStorage.getItem("tokenwise.analysis.v1"));
  expect(previous).not.toContain("Private rationale");
  await page.getByRole("link", { name: "Edit workloads" }).click();
  await page.getByLabel("Monthly requests").fill("2000");
  await page.getByRole("button", { name: "Analyze workload" }).click();
  await expect(page.getByText(/2,000 requests \/ month/)).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("tokenwise.analysis.v1"))).not.toEqual(previous);
});

test("malformed, rejected and unavailable analysis leave manual drafts intact", async ({ page }) => {
  await page.goto("/optimizer");
  await manualCode(page);
  const submit = page.getByRole("button", { name: "Analyze workload" });
  await page.route("**/api/workloads", (route) => route.fulfill({ json: { version: 1, analysis: { schemaVersion: "2" } } }), { times: 1 });
  await submit.click();
  await expect(page.getByText("The analysis response could not be verified. Try again.")).toBeVisible();
  await page.route("**/api/workloads", (route) => route.fulfill({ status: 422, json: { message: "Review the supplied workload." } }), { times: 1 });
  await submit.click();
  await expect(page.getByText("Review the supplied workload.")).toBeVisible();
  await page.route("**/api/workloads", (route) => route.abort(), { times: 1 });
  await submit.click();
  await expect(page.getByText(/could not finish/)).toBeVisible();
  await expect(page.getByLabel("Monthly requests")).toHaveValue("1000");
  await expect(page).toHaveURL(/\/optimizer$/);
});

test("storage denial still permits same-tab results", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "sessionStorage", {
    get() { throw new DOMException("Storage denied", "SecurityError"); },
  }));
  await page.goto("/optimizer");
  await manualCode(page);
  await page.getByRole("button", { name: "Analyze workload" }).click();
  await expect(page.getByText(/could not save a reloadable copy/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Recommended changes" })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "No analysis yet." })).toBeVisible();
});

test("two manually entered workloads reach one real analysis", async ({ page }) => {
  await page.goto("/optimizer");
  await manualCode(page);
  await page.getByRole("button", { name: "Add workload" }).click();
  const second = page.locator(".workload-card").nth(1);
  await second.getByLabel("Provider", { exact: true }).selectOption("anthropic");
  await second.getByLabel("Model", { exact: true }).selectOption(base.modelId);
  await second.getByLabel("Monthly requests").fill("3000");
  await second.getByLabel("Average input tokens").fill("1000");
  await second.getByLabel("Average output tokens").fill("100");
  await second.getByLabel("Task type").selectOption("code");
  await second.getByLabel("Quality requirement").selectOption("good-enough");
  await second.getByLabel("Repeated input prefix (%)").fill("0");
  await second.getByLabel("Requests that can wait 24 hours (%)").fill("0");
  await page.getByRole("button", { name: "Analyze workload" }).click();
  await expect(page.locator(".result-line")).toHaveCount(2);
  await expect(page.getByText(/1,000 requests \/ month/)).toBeVisible();
  await expect(page.getByText(/3,000 requests \/ month/)).toBeVisible();
});

test("the text waterfall keeps grouped attribution as one optimization", async ({ page }) => {
  const observed = { kind: "observed", monthlyUsd: "6000", optimizations: [], evidence: "User supplied an observed monthly token spend." };
  await seed(page, [base], { [base.id]: { ...codeOptions, current: observed } });
  const chart = page.locator(".result-grid").getByRole("heading", { name: "Cost breakdown" }).locator("..");
  await chart.getByText("View breakdown as text").click();
  await expect(chart.getByText("Interacting optimizations", { exact: true })).toBeVisible();
  await expect(chart.getByText("$6,000 to $1,867.52")).toBeVisible();
  await expect(chart.getByText("Prompt caching")).toHaveCount(0);
});
