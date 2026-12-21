import { catalog } from "../../src/lib/catalog/catalog";
import { expect, test, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";

test.skip(!process.env.TOKENWISE_REPORTS_DB_TEST, "Requires the disposable PostgreSQL and PostgREST integration");

const screenshots = process.env.TOKENWISE_P06_SCREENSHOTS;

async function screenshot(page: Page, filename: string) {
  if (screenshots) await page.screenshot({ path: join(screenshots, filename), fullPage: true });
}

async function analyze(page: Page, monthlyRequests: number) {
  const id = "private-workload-id";
  const reviewed = {
    version: 1, catalogVersion: catalog.version,
    workloads: [{ id, providerId: "anthropic", modelId: "anthropic.claude-opus-5-5",
      monthlyRequests, averageInputTokens: 1000, averageOutputTokens: 100, task: "code",
      quality: monthlyRequests > 1000 ? "good-enough" : "cheapest-that-works",
      repeatedPrefixPercent: 51.2, batchEligiblePercent: 40 }],
    optionsByWorkloadId: { [id]: {
      current: { kind: "standard" }, traffic: { kind: "homogeneous" },
      outputTokensIncludeReasoning: true, requiredCapabilities: ["vision", "structuredOutput"],
      batch: { maxDelayHours: 24 },
      caches: [{ modelId: "anthropic.claude-sonnet-5-5", prefixTokens: 512, hitPercent: 75,
        writePercent: 25, ttlMinutes: 5, confirmedPrefixAndRetention: true }],
      commitment: { eligiblePercentOfRemainingSpend: 100 },
    } },
  };
  const result = await page.request.post("/api/workloads", { data: reviewed });
  expect(result.status()).toBe(200);
  const { analysis } = await result.json();
  await page.goto("/results");
  await page.evaluate((snapshot) => sessionStorage.setItem("tokenwise.analysis.v1", JSON.stringify(snapshot)), {
    version: 1, reviewed, analyzedAt: "2026-12-19T18:00:00.000Z", analysis,
  });
  await page.reload();
  await expect(page.getByRole("heading", { name: "Recommended changes" })).toBeVisible();
  return reviewed;
}

test("anonymous save, social preview and consultation work with sessionStorage denied", async ({ page, browser }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  const reviewed = await analyze(page, 1_000_000);
  await page.evaluate(() => {
    Object.defineProperty(window, "sessionStorage", {
      configurable: true,
      get() { throw new DOMException("Storage access denied", "SecurityError"); },
    });
  });
  const headers = { origin: new URL(page.url()).origin };
  const data = { reviewed, attempt: randomUUID(), share: true, intent: "save-report" };
  expect((await page.request.post("/api/reports", { headers: { origin: "https://example.invalid" }, data })).status()).toBe(403);
  expect((await page.request.post("/api/reports", { headers, data: { ...data, share: false } })).status()).toBe(422);
  expect((await page.request.post("/api/reports", { headers, data: { ...data, totals: { annualSavings: "999999" } } })).status()).toBe(422);
  expect((await page.request.post("/api/reports", { headers, data: { ...data, reviewed: { ...reviewed, catalogVersion: "obsolete" } } })).status()).toBe(409);
  expect((await page.request.post("/api/reports", { headers, data: { oversized: "x".repeat(70_000) } })).status()).toBe(413);
  await screenshot(page, "p06-live-save.png");
  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: "Save report", exact: true }).click();
  const create = dialog.getByRole("button", { name: "Create public report" });
  await screenshot(page, "p06-save-form.png");
  await create.click();
  await expect(create).toBeVisible();
  await dialog.getByLabel("I agree to create a public report.").check();
  await create.click();
  await expect(dialog.getByRole("heading", { name: "Public report created" })).toBeFocused();
  await screenshot(page, "p06-saved.png");
  const url = (await dialog.getByRole("link", { name: "Open public report" }).getAttribute("href"))!;
  expect(url).toMatch(/\/report\/[a-f0-9]{48}$/);

  const visitor = await browser.newContext({ viewport: { width: 1440, height: 1000 }, permissions: ["clipboard-read", "clipboard-write"] });
  try {
    const publicPage = await visitor.newPage();
    expect((await publicPage.goto(url))?.status()).toBe(200);
    await expect(publicPage.getByText("$49,589.76", { exact: false }).first()).toBeVisible();
    await publicPage.getByText("Calculation assumptions and evidence").click();
    await expect(publicPage.getByText(/512 prefix tokens, 75% reads, 25% writes/)).toBeVisible();
    await expect(publicPage.locator('link[rel="canonical"]')).toHaveAttribute("href", url);
    await expect(publicPage.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
    await expect(publicPage.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    expect(await publicPage.content()).not.toContain("private-workload-id");
    const og = (await publicPage.locator('meta[property="og:image"]').getAttribute("content"))!;
    const image = await publicPage.request.get(og);
    expect(image.ok()).toBe(true);
    expect(image.headers()["content-type"]).toContain("image/png");
    const buffer = await image.body();
    expect([buffer.readUInt32BE(16), buffer.readUInt32BE(20)]).toEqual([1200, 630]);
    if (screenshots) writeFileSync(join(screenshots, "p06-og.png"), buffer);
    await publicPage.getByRole("button", { name: "Copy report link" }).click();
    await expect(publicPage.getByText("Report link copied.")).toBeVisible();
    expect(await publicPage.evaluate(() => navigator.clipboard.readText())).toBe(url);
    await screenshot(publicPage, "p06-public-1440.png");
    for (const width of [320, 360, 390, 768, 1024, 1440, 1920]) {
      await publicPage.setViewportSize({ width, height: 900 });
      expect(await publicPage.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await publicPage.setViewportSize({ width: 360, height: 800 });
    await screenshot(publicPage, "p06-public-360.png");
    expect((await publicPage.request.get(url.replace(/[a-f0-9]{48}$/, "0".repeat(48)))).status()).toBe(404);
  } finally {
    await visitor.close();
  }

  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(page.getByRole("button", { name: "Save report", exact: true })).toBeFocused();
  await page.getByRole("button", { name: "Request a Meterline consultation" }).click();
  await screenshot(page, "p06-consultation.png");
  await dialog.getByLabel("Email address").fill("consultation@example.invalid");
  await dialog.getByLabel("I agree to create a public report.").check();
  await dialog.getByLabel(/Record my explicit interest/).check();
  await dialog.getByRole("button", { name: "Record interest and create report" }).click();
  await expect(dialog.getByRole("heading", { name: "Interest recorded" })).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Save report", exact: true }).click();
  await expect(dialog.getByRole("link", { name: "Open public report" })).toHaveAttribute("href", url);
  await expect(dialog.getByRole("button", { name: "Start a new submission" })).toHaveCount(0);
});

test("email unavailability preserves the report and price-drop consent stays separate", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await analyze(page, 1000);
  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: "Save report", exact: true }).click();
  await dialog.getByLabel("Email me the report link").check();
  await dialog.getByLabel("Email address").fill("invalid-email");
  expect(await dialog.getByLabel("Email address").evaluate((field: HTMLInputElement) => field.validity.typeMismatch)).toBe(true);
  await dialog.getByLabel("Email address").fill("report@example.invalid");
  await dialog.getByLabel("Company (optional)").fill("Private Company Example");
  await dialog.getByLabel("I agree to create a public report.").check();
  let committedUrl: string | undefined;
  await page.route("**/api/reports", async (route) => {
    const response = await route.fetch();
    expect(response.ok()).toBe(true);
    committedUrl = (await response.json()).url;
    await route.abort();
  }, { times: 1 });
  await dialog.getByRole("button", { name: "Create public report" }).click();
  await expect(dialog.getByText(/report could not be confirmed/)).toBeVisible();
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toMatch(/report@example\.invalid|Private Company Example/);
  await page.reload();
  await page.getByRole("button", { name: "Save report", exact: true }).click();
  await expect(dialog.getByRole("heading", { name: "Public report created" })).toBeVisible();
  await expect(dialog.getByText("Email is pending. Your public link is ready.")).toBeVisible();
  const url = (await dialog.getByRole("link", { name: "Open public report" }).getAttribute("href"))!;
  expect(url).toBe(committedUrl);
  await dialog.getByRole("button", { name: "Retry report email" }).click();
  await expect(dialog.getByText("Email service is unavailable. Your public link is ready.")).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Open public report" })).toHaveAttribute("href", url);
  const report = await page.request.get(url);
  expect(report.status()).toBe(200);
  const html = await report.text();
  expect(html).not.toContain("report@example.invalid");
  expect(html).not.toContain("Private Company Example");
  await dialog.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Tell me when prices drop for my stack" }).click();
  await expect(dialog.getByLabel(/Record my interest in future price-drop notifications/)).not.toBeChecked();
  await screenshot(page, "p06-price-drop.png");
  await dialog.getByLabel("Email address").fill("price-drop@example.invalid");
  await dialog.getByLabel("I agree to create a public report.").check();
  await dialog.getByLabel(/Record my interest in future price-drop notifications/).check();
  await dialog.getByRole("button", { name: "Record interest and create report" }).click();
  await expect(dialog.getByRole("heading", { name: "Interest recorded" })).toBeVisible();
});

test("reviewed AI and manual intake can restart saving after a confirmed missing report", async ({ page }) => {
  let extract = true;
  await page.route("**/api/intake", (route) => extract ? route.fulfill({ json: {
    workloads: [{ providerId: "openai", modelId: "openai.gpt-6.3-astra", monthlyRequests: 40_000,
      averageInputTokens: 1200, averageOutputTokens: 350, task: "chat", quality: "good-enough",
      repeatedPrefixPercent: 0, batchEligiblePercent: 0, unresolvedModel: null,
      inferences: [{ field: "task", reason: "The description refers to support chat." }] }],
    warnings: [],
  } }) : route.fulfill({ status: 504, json: { message: "Extraction timed out. Continue manually." } }));
  await page.goto("/optimizer");
  await page.getByRole("button", { name: "Chat assistant" }).click();
  await page.getByRole("button", { name: "Extract workloads" }).click();
  await expect(page.getByText("Inferred: The description refers to support chat.")).toBeVisible();
  await page.getByLabel("Monthly requests").fill("50000");
  await page.getByLabel("I reviewed this extracted workload").check();

  extract = false;
  await page.getByRole("button", { name: "Extract workloads" }).click();
  await expect(page.getByText("Extraction timed out. Continue manually.")).toBeVisible();
  await page.getByRole("button", { name: "Add workload" }).click();
  const manual = page.locator(".workload-card").last();
  await manual.getByLabel("Provider", { exact: true }).selectOption("anthropic");
  await manual.getByLabel("Model", { exact: true }).selectOption("anthropic.claude-opus-5-5");
  await manual.getByLabel("Monthly requests").fill("3000");
  await manual.getByLabel("Average input tokens").fill("1000");
  await manual.getByLabel("Average output tokens").fill("100");
  await manual.getByLabel("Task type").selectOption("code");
  await manual.getByLabel("Quality requirement").selectOption("good-enough");
  await manual.getByLabel("Repeated input prefix (%)").fill("0");
  await manual.getByLabel("Requests that can wait 24 hours (%)").fill("0");
  await page.getByRole("button", { name: "Analyze workload" }).click();
  await expect(page.locator(".result-line")).toHaveCount(2);
  await page.getByRole("button", { name: "Save report", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("I agree to create a public report.").check();
  await dialog.getByLabel("Email me the report link").check();
  await dialog.getByLabel("Email address").fill("original@example.invalid");
  let firstAttempt: string | undefined;
  await page.route("**/api/reports", (route) => {
    firstAttempt = route.request().postDataJSON().attempt;
    return route.fulfill({ status: 503, json: { message: "Temporary test storage outage." } });
  }, { times: 1 });
  const create = dialog.getByRole("button", { name: "Create public report" });
  const close = dialog.getByRole("button", { name: "Close" });
  const save = page.getByRole("button", { name: "Save report", exact: true });
  const restart = dialog.getByRole("button", { name: "Start a new submission" });
  await create.click();
  await expect(dialog.getByText("Temporary test storage outage.")).toBeVisible();
  await expect(restart).toHaveCount(0);
  await close.click();
  await page.route("**/api/reports/recover", (route) => route.fulfill({ json: { status: "pending" } }), { times: 1 });
  await save.click();
  await expect(dialog.getByText(/still being saved/)).toBeVisible();
  await expect(restart).toHaveCount(0);
  await close.click();
  await save.click();
  await expect(dialog.getByText(/No saved report was found/)).toBeVisible();
  await dialog.getByLabel("Email address").fill("updated@example.invalid");
  const recheck = page.waitForResponse((response) => response.url().endsWith("/api/reports/recover"));
  await restart.click();
  expect((await (await recheck).json()).status).toBe("missing");
  await expect(restart).toHaveCount(0);
  const newRequest = page.waitForRequest((request) => request.url().endsWith("/api/reports") && request.method() === "POST");
  await create.click();
  const { attempt, contact } = (await newRequest).postDataJSON();
  expect(firstAttempt).toBeDefined();
  expect(attempt).not.toBe(firstAttempt);
  expect(contact.email).toBe("updated@example.invalid");
  await expect(dialog.getByRole("heading", { name: "Public report created" })).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();
  await page.reload();
  await expect(page.locator(".result-line")).toHaveCount(2);
});
