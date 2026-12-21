import { expect, test } from "@playwright/test";

for (const width of [320, 360, 412]) {
  test(`the landing header and hero remain in place while fonts load at ${width}px`, async ({ page }) => {
    let releaseFonts!: () => void;
    const fontGate = new Promise<void>((resolve) => { releaseFonts = resolve; });
    const fonts: string[] = [];
    await page.route("**/*.woff2", async (route) => {
      fonts.push(route.request().url());
      await fontGate;
      await route.continue();
    });

    await page.setViewportSize({ width, height: 823 });
    const geometry = () => page.evaluate(() => {
      const rect = (selector: string) => document.querySelector(selector)!.getBoundingClientRect();
      const brand = rect(".brand");
      const cta = rect(".header-cta");
      const nav = rect(".site-header nav");
      const hero = rect(".hero-visual");
      const copy = rect(".hero-copy");
      return {
        header: rect(".site-header").height, figure: hero.top,
        linksFit: brand.right <= cta.left && nav.top >= Math.max(brand.bottom, cta.bottom) - 1,
        copyFits: copy.bottom <= hero.top + 1,
        width: document.documentElement.scrollWidth,
      };
    });

    try {
      await page.goto("/", { waitUntil: "domcontentloaded" });
      await expect.poll(() => fonts.length).toBeGreaterThan(0);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const before = await geometry();
      releaseFonts();
      await page.evaluate(() => document.fonts.ready);
      const after = await geometry();

      expect(before.linksFit && after.linksFit).toBe(true);
      expect(before.copyFits && after.copyFits).toBe(true);
      expect(Math.max(before.width, after.width)).toBeLessThanOrEqual(width);
      expect(Math.abs(before.header - after.header)).toBeLessThanOrEqual(1);
      expect(Math.abs(before.figure - after.figure)).toBeLessThanOrEqual(18);
    } finally { releaseFonts(); }
  });
}

test("the privacy FAQ is available as a keyboard-operated disclosure", async ({ page }) => {
  await page.goto("/");
  const icon = await page.locator('link[rel="icon"]').getAttribute("href");
  expect(icon).toBeTruthy();
  expect((await page.request.get(icon!)).ok()).toBe(true);
  const question = page.getByText("Is my data stored?", { exact: true });
  await question.focus();
  await expect(question).toBeFocused();
  await page.keyboard.press("Enter");
  const answer = question.locator("..").locator("p");
  await expect(answer).toBeVisible();
  await expect(answer).toContainText("Manual workload drafts stay in your browser");
  await expect(answer).toContainText("sends your description to Groq");
  await expect(answer).toContainText("anyone with the link can view them");
  await expect(answer).toContainText("excludes contact details and raw descriptions");
  await page.keyboard.press("Space");
  await expect(answer).toBeHidden();
});
