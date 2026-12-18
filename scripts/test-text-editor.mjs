import { chromium } from "playwright-core";
import { existsSync, readFileSync } from "node:fs";
import { resolve, extname } from "node:path";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 950 },
  });
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 350));
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    const p = url.pathname === "/" ? "/index.html" : url.pathname;
    const file = resolve("web/out", "." + p + (extname(p) ? "" : ".html"));
    return existsSync(file)
      ? route.fulfill({ path: file })
      : route.fulfill({ status: 404, body: "missing" });
  });
  await page.goto(
    "https://sketchuml.test/#example=" +
      encodeURIComponent(readFileSync("docs/orders.puml", "utf8")),
  );
  await page
    .locator(".canvas img")
    .waitFor({ timeout: 20000 })
    .catch(async (e) => {
      console.log(errors, await page.locator("body").innerText());
      throw e;
    });
  await page.getByRole("button", { name: "Edit text", exact: true }).click();
  await page
    .locator(".editable-diagram text")
    .filter({ hasText: "Orders API" })
    .click();
  const size = page.getByRole("spinbutton", { name: "Font size" });
  await size.fill("28");
  await size.press("Enter");
  await page.waitForFunction(
    () =>
      document
        .querySelector(".editable-diagram text.selected-text")
        ?.getAttribute("font-size") === "28px",
  );
  await page.getByLabel("Text color", { exact: true }).fill("#e03131");
  await page.waitForFunction(
    () =>
      document
        .querySelector(".editable-diagram text.selected-text")
        ?.getAttribute("fill") === "#e03131",
  );
  await page.screenshot({ path: ".cache/text-editor-desktop.png" });
  await page.locator('summary[aria-label="Export"]').click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page
      .getByRole("button", { name: "Download EXCALIDRAW", exact: false })
      .click(),
  ]);
  const exported = JSON.parse(readFileSync(await download.path(), "utf8"));
  const edited = exported.elements.find((e) => e.text === "Orders API");
  assert.equal(edited.fontSize, 28);
  assert.equal(edited.strokeColor, "#e03131");

  await page.getByRole("button", { name: "Undo edit", exact: true }).click();
  await page.waitForFunction(
    () =>
      document
        .querySelector(".editable-diagram text.selected-text")
        ?.getAttribute("fill") === "#1e1e1e",
  );
  await page.getByRole("button", { name: "Reset this label" }).click();
  await page.waitForFunction(
    () =>
      document
        .querySelector(".editable-diagram text.selected-text")
        ?.getAttribute("font-size") === "20px",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  const selected = page.locator(".editable-diagram text.selected-text");
  await page.getByRole("button", { name: "Increase font size" }).click();
  await page.getByRole("button", { name: "Use #1971c2" }).click();
  await page.waitForFunction(
    () =>
      document
        .querySelector(".editable-diagram text.selected-text")
        ?.getAttribute("fill") === "#1971c2",
  );
  assert.equal(await selected.getAttribute("font-size"), "21px");
  await page.screenshot({ path: ".cache/text-editor-mobile.png" });
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Edit text", exact: true }).click();
  await page.getByRole("button", { name: "Undo edit" }).click();
  await page.waitForFunction(() =>
    Array.from(document.querySelectorAll(".editable-diagram text")).some(
      (t) =>
        t.textContent.includes("Orders API") &&
        t.getAttribute("fill") === "#1e1e1e" &&
        t.getAttribute("font-size") === "21px",
    ),
  );
  assert.deepEqual(errors, []);
  console.log(
    "Passed click selection, measured size, color, undo, reset and mobile layout.",
  );
} finally {
  await browser.close();
}
