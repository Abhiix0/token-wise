import { expect, test } from "@playwright/test";

test("model availability follows provider and clears stale selections", async ({ page }) => {
  await page.goto("/optimizer");
  await page.getByRole("button", { name: "Configure manually" }).click();
  const provider = page.getByRole("combobox", { name: "Provider", exact: true });
  const model = page.getByRole("combobox", { name: "Model", exact: true });
  await expect(model).toBeDisabled();
  await expect(model).toHaveAccessibleDescription("Select a provider to see models.");
  await provider.selectOption("openai");
  await model.selectOption("openai.gpt-6.3-astra");
  await expect(model).toHaveValue("openai.gpt-6.3-astra");
  await provider.selectOption("anthropic");
  await expect(model).toHaveValue("");
  await expect(model).toHaveAccessibleDescription("Choose a model for this provider.");
  await expect(model.locator("option", { hasText: "GPT-6.3 Astra" })).toHaveCount(0);
  await model.selectOption("anthropic.claude-sonnet-5-5");
  await expect(page.locator("summary", { hasText: "Workload 1" })).toContainText("Claude Sonnet 5.5");
});

test("pricing sources and conditional bands are discoverable on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto("/");
  await page.getByRole("link", { name: "Pricing data" }).click();
  await expect(page).toHaveURL(/#pricing$/);
  const pricing = page.locator("#pricing");
  await pricing.locator("summary").filter({ hasText: /^OpenAI$/ }).click();
  const astra = pricing.locator(".catalog-model").filter({ has: page.locator("summary").filter({ hasText: /^GPT-6.3 Astra$/ }) });
  await astra.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(astra.getByText("Up to 272,000 input tokens")).toBeVisible();
  await expect(astra.getByText("Over 272,000 input tokens")).toBeVisible();
  await expect(pricing.getByText("USD per million tokens", { exact: false })).toBeVisible();
  await expect(astra.getByRole("link", { name: "OpenAI API pricing" })).toHaveAttribute("href", "https://developers.openai.com/api/docs/pricing");
  await expect(astra.locator("time")).toHaveAttribute("datetime", "2026-12-19");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
