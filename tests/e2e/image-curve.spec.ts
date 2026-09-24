import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import sharp from "sharp";

async function image(svg: string) {
  return sharp(Buffer.from(svg)).png().toBuffer();
}

test("transparent contour, redraw, Desmos export, and JSON recovery", async ({
  page,
}, testInfo) => {
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/other/image-curve/");
  const alpha = await image(
    '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="180"><path fill="black" fill-rule="evenodd" d="M20 20H220V160H20Z M90 60H150V120H90Z"/></svg>'
  );
  await page
    .locator('input[type="file"][accept*="image/png"]')
    .setInputFiles({ name: "hole.png", mimeType: "image/png", buffer: alpha });

  await expect(page.locator(".image-curve-status")).toContainText("已提取", { timeout: 90_000 });
  await expect(page.locator(".image-curve-plot svg")).toBeVisible();
  await expect(page.locator(".image-curve-plot svg path[role=button]").first()).toBeAttached();
  expect(
    await page.locator(".image-curve-plot svg path[stroke]:not([stroke=transparent])").count()
  ).toBeGreaterThan(0);
  await expect(page.getByLabel("当前曲线 Desmos 表达式")).not.toHaveValue("");
  const count = await page.locator(".image-curve-navigation option").count();
  expect(count).toBeGreaterThanOrEqual(2);

  await page.getByTitle("显示插值节点").click();
  await expect(page.getByTitle("显示插值节点")).toHaveAttribute("aria-pressed", "true");
  await page.getByTitle("下一条曲线").click();
  await page.getByTitle("逐段重描当前曲线").click();
  const plot = page.locator(".image-curve-plot svg");
  const bounds = await plot.boundingBox();
  expect(bounds).not.toBeNull();
  await page.mouse.move(bounds!.x + bounds!.width * 0.35, bounds!.y + bounds!.height * 0.45);
  await page.mouse.down();
  await page.mouse.move(bounds!.x + bounds!.width * 0.45, bounds!.y + bounds!.height * 0.4, {
    steps: 6,
  });
  await page.mouse.move(bounds!.x + bounds!.width * 0.56, bounds!.y + bounds!.height * 0.46, {
    steps: 6,
  });
  await page.mouse.up();
  await expect(page.locator(".image-curve-status")).toContainText("已重描");
  await expect(page.locator(".image-curve-navigation select")).toContainText("已重描");
  const currentExpression = await page.getByLabel("当前曲线 Desmos 表达式").inputValue();
  await page.getByRole("button", { name: "复制当前" }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(currentExpression);

  const [textDownload, jsonDownload] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "表达式", exact: true }).click(),
  ]).then(async ([text]) => {
    const jsonPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "项目 JSON" }).click();
    return [text, await jsonPromise] as const;
  });
  const expressions = await readFile(await textDownload.path(), "utf8");
  expect(expressions).toContain("\\le");
  const json = await readFile(await jsonDownload.path(), "utf8");
  expect(JSON.parse(json).segments.some((segment: { edited: boolean }) => segment.edited)).toBe(
    true
  );

  await page.locator('input[type="file"][accept*="json"]').setInputFiles({
    name: "project.json",
    mimeType: "application/json",
    buffer: Buffer.from(json),
  });
  await expect(page.locator(".image-curve-status")).toContainText("已恢复");
  await expect(page.locator(".image-curve-navigation select")).toContainText("已重描");
  expect(await page.getByLabel("当前曲线 Desmos 表达式").inputValue()).toBe(currentExpression);
  const invalid = JSON.parse(json);
  invalid.version = 2;
  await page.locator('input[type="file"][accept*="json"]').setInputFiles({
    name: "invalid.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(invalid)),
  });
  await expect(page.locator(".image-curve-error")).toContainText("项目版本不受支持");
  await expect(page.locator(".image-curve-navigation select")).toContainText("已重描");

  page.once("dialog", (dialog) => dialog.dismiss());
  await page.getByRole("button", { name: "重新提取" }).click();
  await expect(page.locator(".image-curve-navigation select")).toContainText("已重描");
  await page.screenshot({ path: testInfo.outputPath("desktop.png"), fullPage: true });
});

test("opaque and blank images show distinct processing outcomes", async ({ page }) => {
  await page.goto("/other/image-curve/");
  const opaque = await image(
    '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="160"><rect width="220" height="160" fill="white"/><circle cx="110" cy="80" r="48" fill="black"/></svg>'
  );
  await page
    .locator('input[type="file"][accept*="image/png"]')
    .setInputFiles({ name: "circle.png", mimeType: "image/png", buffer: opaque });
  await expect(page.locator(".image-curve-status")).toContainText("已提取");
  await page.getByRole("button", { name: "重新提取" }).click();
  await expect(page.locator(".image-curve-status")).toContainText("已提取");

  const light = await image(
    '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="160"><rect width="220" height="160" fill="black"/><circle cx="110" cy="80" r="48" fill="white"/></svg>'
  );
  await page
    .locator('input[type="file"][accept*="image/png"]')
    .setInputFiles({ name: "light.png", mimeType: "image/png", buffer: light });
  await expect(page.locator(".image-curve-status")).toContainText("已提取");
  await expect(page.locator(".image-curve-header p")).toContainText("light.png");

  const blank = await image(
    '<svg xmlns="http://www.w3.org/2000/svg" width="220" height="160"><rect width="220" height="160" fill="white"/></svg>'
  );
  await page
    .locator('input[type="file"][accept*="image/png"]')
    .setInputFiles({ name: "blank.png", mimeType: "image/png", buffer: blank });
  await expect(page.locator(".image-curve-error")).toContainText("没有识别到可拟合的轮廓");

  await page.locator('input[type="file"][accept*="image/png"]').setInputFiles({
    name: "large.png",
    mimeType: "image/png",
    buffer: Buffer.alloc(30 * 1024 * 1024 + 1),
  });
  await expect(page.locator(".image-curve-error")).toContainText("30 MB");
});

test("mobile layout and dark theme keep plot and inspector usable", async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => localStorage.setItem("theme", "dark"));
  await page.goto("/other/image-curve/");
  const alpha = await image(
    '<svg xmlns="http://www.w3.org/2000/svg" width="180" height="160"><path fill="black" d="M20 20H160V140H20Z"/></svg>'
  );
  await page
    .locator('input[type="file"][accept*="image/png"]')
    .setInputFiles({ name: "square.png", mimeType: "image/png", buffer: alpha });
  await expect(page.locator(".image-curve-status")).toContainText("已提取");
  const bounds = await page.locator(".image-curve-workbench").boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.width).toBeLessThanOrEqual(390);
  await expect(page.getByLabel("当前曲线 Desmos 表达式")).toBeVisible();
  await expect(page.getByRole("button", { name: "Music player" })).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath("mobile-dark.png"), fullPage: true });
});
