import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function manual(page: Page) {
  await page.getByRole("button", { name: "Configure manually" }).click();
  await page.getByLabel("Provider", { exact: true }).selectOption("openai");
  await page.getByLabel("Model", { exact: true }).selectOption("openai.gpt-6.3-astra");
  await page.getByLabel("Monthly requests").fill("40000");
  await page.getByLabel("Average input tokens").fill("1200");
  await page.getByLabel("Average output tokens").fill("350");
  await page.getByLabel("Task type").selectOption("chat");
  await page.getByLabel("Quality requirement").selectOption("good-enough");
  await page.getByLabel("Repeated input prefix (%)").fill("0");
  await page.getByLabel("Requests that can wait 24 hours (%)").fill("20");
}

test("manual workloads persist, validate on the server and clear explicitly", async ({ page }) => {
  await page.goto("/optimizer");
  await manual(page);
  await page.reload();
  await expect(page.getByLabel("Monthly requests")).toHaveValue("40000");
  await expect(page.getByLabel("Model", { exact: true })).toHaveValue("openai.gpt-6.3-astra");
  await page.getByLabel("Monthly requests").fill("-1");
  await page.getByRole("button", { name: "Analyze workload" }).click();
  await expect(page.getByLabel("Monthly requests")).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Monthly requests").fill("40000");
  await page.getByRole("button", { name: "Analyze workload" }).click();
  await expect(page).toHaveURL(/\/results$/);
  await expect(page.getByText("Conditional estimate", { exact: false }).first()).toBeVisible();
  await page.getByRole("link", { name: "Edit workloads" }).click();
  await page.getByRole("button", { name: "Clear workload drafts" }).click();
  await page.reload();
  await expect(page.getByText("No workloads added yet.")).toBeVisible();
});

test("corrupt storage is discarded and manual entry remains available", async ({ page }) => {
  await page.goto("/optimizer");
  await page.evaluate(() => localStorage.setItem("tokenwise.workloads.v1", "{broken"));
  await page.reload();
  await expect(page.getByText("No workloads added yet.")).toBeVisible();
  await manual(page);
  await expect(page.getByText("Ready to analyze.")).toBeVisible();
});

test("extraction appends an editable inferred draft and requires review", async ({ page }) => {
  await page.route("**/api/intake", (route) => route.fulfill({ json: {
    workloads: [{ providerId: "openai", modelId: "openai.gpt-6.3-astra", monthlyRequests: 40_000,
      averageInputTokens: 1200, averageOutputTokens: 350, task: "chat", quality: "good-enough",
      repeatedPrefixPercent: 0, batchEligiblePercent: 0, unresolvedModel: null,
      inferences: [{ field: "task", reason: "The description refers to support chat." }] }],
    warnings: [],
  } }));
  await page.goto("/optimizer");
  await manual(page);
  await page.getByRole("button", { name: "Chat assistant" }).click();
  await page.getByRole("button", { name: "Extract workloads" }).click();
  await expect(page.getByText("Inferred: The description refers to support chat.")).toBeVisible();
  await expect(page.getByLabel("Monthly requests")).toHaveCount(2);
  await page.getByRole("button", { name: "Analyze workload" }).click();
  await expect(page.getByText("Confirm that you reviewed each extracted workload.")).toBeVisible();
  await page.getByLabel("Monthly requests").last().fill("50000");
  await page.getByLabel("I reviewed this extracted workload").check();
  await page.getByRole("button", { name: "Analyze workload" }).click();
  await expect(page).toHaveURL(/\/results$/);
  await expect(page.getByText(/50,000 requests/)).toBeVisible();
  await expect(page.getByText(/40,000 requests/)).toBeVisible();
});

for (const [status, message] of [[504, "Extraction timed out. Continue manually."], [429, "Daily extraction budget reached. Continue manually."]] as const) {
  test(`extraction failure ${status} maintains manual fallback`, async ({ page }) => {
    await page.route("**/api/intake", (route) => route.fulfill({ status, json: { message } }));
    await page.goto("/optimizer");
    await page.getByRole("button", { name: "Chat assistant" }).click();
    await page.getByRole("button", { name: "Extract workloads" }).click();
    await expect(page.getByText(message)).toBeVisible();
    await manual(page);
    await expect(page.getByText("Ready to analyze.")).toBeVisible();
    await page.getByRole("button", { name: "Analyze workload" }).click();
    await expect(page).toHaveURL(/\/results$/);
  });
}

test("mobile workload entry is reachable by keyboard and stays within the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/optimizer");
  const configure = page.getByRole("button", { name: "Configure manually" });
  await expect(configure).toBeEnabled();
  await configure.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Add workload" })).toBeFocused();
  await expect(page.getByLabel("Provider", { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
