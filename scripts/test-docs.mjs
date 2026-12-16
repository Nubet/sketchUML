import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { resolve, extname } from "node:path";
import { chromium } from "playwright-core";
import navigation from "../docs/navigation.json" with { type: "json" };
const origin = "https://sketchuml.test";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const context = await browser.newContext({
    permissions: ["clipboard-read", "clipboard-write"],
  });
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const path = url.pathname === "/" ? "/index.html" : url.pathname;
    const file = resolve(
      "web/out",
      "." + path + (extname(path) ? "" : ".html"),
    );
    if (!existsSync(file))
      return route.fulfill({ status: 404, body: "Missing asset" });
    return route.fulfill({ path: file });
  });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.setDefaultTimeout(10000);
  for (const { slug, title } of navigation.pages) {
    const path =
      "web/out/docs" + (slug === "index" ? "" : "/" + slug) + ".html";
    assert.ok(
      readFileSync(path, "utf8").includes("<h1>" + title + "</h1>"),
      slug,
    );
  }
  await page.goto(origin + "/docs/sequence");
  await page.getByRole("button", { name: "Code", exact: true }).first().click();
  await page.locator("pre").filter({ hasText: "activate Store" }).waitFor();
  await page.getByRole("button", { name: "Copy as Markdown" }).click();
  await page.getByText("Copied", { exact: true }).waitFor();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(
    copied.includes("@startuml") &&
      copied.includes(origin + "/diagrams/sequence-detail.png"),
  );
  await page.evaluate(() => localStorage.setItem("source", "saved draft"));
  const [editor] = await Promise.all([
    context.waitForEvent("page"),
    page.getByText("Open in editor", { exact: false }).first().click(),
  ]);
  await editor.locator(".example-note").waitFor({ timeout: 10000 });
  await editor.locator(".canvas img").waitFor({ timeout: 15000 });
  assert.equal(
    await editor.evaluate(() => localStorage.getItem("source")),
    "saved draft",
  );
  assert.ok(
    await editor
      .locator(".editor")
      .getByText("Place order", { exact: false })
      .count(),
  );
  await editor.close();
  await page.getByRole("searchbox").fill("abort path");
  await page.locator('nav a[href="/docs/code-to-diagram"]').waitFor();
  await page.goto(origin + "/docs/login-flow");
  const [recipe] = await Promise.all([
    context.waitForEvent("page"),
    page.getByText("Open in editor", { exact: false }).first().click(),
  ]);
  await recipe.locator(".canvas img").waitFor({ timeout: 15000 });
  await recipe.locator('summary[aria-label="Advanced Settings"]').click();
  await recipe.getByRole("button", { name: "Text", exact: true }).click();
  assert.equal(
    await recipe
      .getByLabel("Font family")
      .locator("option:checked")
      .textContent(),
    "Comic Shanns",
  );
  await recipe.close();
  await page.goto(origin + "/docs/cli#role-fill");
  await page.locator("#role-fill").waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Toggle navigation" }).click();
  await page.getByRole("searchbox").fill("transparency");
  await page.locator('nav a[href="/docs/export"]').waitFor();
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth),
    390,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Verified exported docs, Markdown clipboard, draft isolation, search and mobile navigation.",
  );
} finally {
  await browser.close();
}
