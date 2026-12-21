import { expect, test } from "@playwright/test";

test("landing shows the example and the primary CTA opens the optimizer", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/Find the hidden\s*cost in your AI stack\./);
  await expect(page.getByText("Illustrative example · USD")).toBeVisible();
  await expect(page.getByRole("list").filter({ hasText: "DeepSeek" }).getByRole("listitem")).toHaveCount(6);
  await page.getByRole("main").getByRole("link", { name: "Analyze My Workload" }).first().click();
  await expect(page).toHaveURL(/\/optimizer$/);
  await expect(page.getByRole("heading", { name: "What are you building?" })).toBeVisible();
});

test("example prompts populate editable text without creating workloads", async ({ page }) => {
  await page.goto("/optimizer");
  await page.getByRole("button", { name: "Chat assistant" }).click();
  const description = page.getByRole("textbox", { name: "Describe your AI workload" });
  await expect(description).toHaveValue(/40,000 chats/);
  await expect(description).toBeFocused();
  await description.fill("Edited example");
  await expect(description).toHaveValue("Edited example");
  await expect(page.getByText("No workloads added yet.")).toBeVisible();
});

test("manual drafts can be added, edited, collapsed, and removed", async ({ page }) => {
  await page.goto("/optimizer");
  await page.getByRole("button", { name: "Configure manually" }).click();
  await page.getByRole("combobox", { name: "Provider", exact: true }).selectOption("openai");
  await page.getByRole("combobox", { name: "Model", exact: true }).selectOption("openai.gpt-6.3-astra");
  await page.getByLabel("Repeated input prefix (%)").fill("30");
  await page.getByLabel("Requests that can wait 24 hours (%)").fill("50");
  const summary = page.locator("summary").filter({ hasText: "Workload 1" });
  await expect(summary).toContainText("GPT-6.3 Astra");
  await summary.click();
  await expect(page.getByLabel("Repeated input prefix (%)")).toBeHidden();
  await summary.click();
  await expect(page.getByLabel("Requests that can wait 24 hours (%)")).toHaveValue("50");
  await page.getByRole("button", { name: "Add workload" }).click();
  await expect(page.getByText("2 manual workloads")).toBeVisible();
  await page.getByRole("button", { name: "Remove workload 1" }).click();
  await expect(summary).toHaveCount(0);
  await expect(page.getByText("1 manual workload")).toBeVisible();
});

test("results show an empty state until the example is explicitly requested", async ({ page }) => {
  await page.goto("/results");
  await expect(page.getByRole("heading", { name: "No analysis yet." })).toBeVisible();
  await page.getByRole("link", { name: "Explore Example" }).click();
  await expect(page.getByText("Illustrative example · USD")).toBeVisible();
  await expect(page.getByText("$17,280 per year")).toBeVisible();
  await page.getByText("View breakdown as text").click();
  await expect(page.getByText("Committed capacity", { exact: true })).toBeVisible();
});

test("public example presents the same savings with accessible disclosures", async ({ page }) => {
  const response = await page.goto("/report/example");
  expect(response?.status()).toBe(200);
  await expect(page.getByText(/Report #example · Illustrative USD/)).toBeVisible();
  await expect(page.getByText("$17,280", { exact: true }).first()).toBeVisible();
  await page.getByText("Methodology", { exact: true }).click();
  await expect(page.getByText(/Annual savings multiply/)).toBeVisible();
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Share example" }).click();
  await expect(page.getByRole("status")).toHaveText("Example report link copied.");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
});

test("unknown reports give a 404 and no savings data", async ({ page }) => {
  const response = await page.goto("/report/unknown");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "Page not found." })).toBeVisible();
  await expect(page.getByText("Estimated annual savings")).toHaveCount(0);
});

for (const width of [320, 360, 390, 768, 1024, 1440, 1920]) {
  test(`primary screens fit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/optimizer", "/results?example=1", "/report/example"]) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      if (path === "/optimizer") await page.getByRole("button", { name: "Add workload" }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
    }
  });
}

test("keyboard users can skip navigation and see focus", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("main").getByRole("link", { name: "Analyze My Workload" }).first()).toBeFocused();
});
