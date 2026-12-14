import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";

const cases = {
  fulfillment: [
    "PurchaseOrder",
    "PaymentGateway",
    "CardPaymentGateway",
    "1..*",
    "0..*",
  ],
  portal: [
    "Registered customer",
    "Verify account ownership",
    "Order history",
    "«extend»",
  ],
  checkout: ["[Item unavailable]", "Release reserved inventory", "alt", "opt"],
  class: ["Account", "Admin", "Order", "Item", "places", "0..*", "1..*"],
  "use-case": [
    "Customer",
    "Store",
    "Place order",
    "Verify payment",
    "«include»",
  ],
  sequence: [
    "Customer",
    "Store",
    "Bank",
    "Verify payment",
    "Approved",
    "Confirm order",
  ],
};

test("standalone exports", async (t) => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({ offline: true });
    for (const [name, labels] of Object.entries(cases)) {
      for (const variant of ["class", "sequence"].includes(name)
        ? ["sketch", "reference"]
        : ["sketch"]) {
        const path = "examples/" + name + "/" + variant;
        await t.test(path, async () => {
          const png = readFileSync(path + ".png");
          assert.equal(png.toString("ascii", 1, 4), "PNG");
          const svg = readFileSync(path + ".svg", "utf8");
          const info = await page.evaluate(async (xml) => {
            const doc = new DOMParser().parseFromString(xml, "image/svg+xml");
            if (doc.querySelector("parsererror,image,script,foreignObject"))
              throw Error("Invalid standalone SVG");
            const root = document.importNode(doc.documentElement, true);
            document.body.replaceChildren(root);
            const text = Array.from(
              root.querySelectorAll("text"),
              (node) => node.textContent,
            );
            const faces = await document.fonts.load(
              "20px Excalifont",
              text.join(""),
            );
            await document.fonts.ready;
            const bounds = root.getBBox();
            const { width, height } = root.viewBox.baseVal;
            return {
              text,
              width,
              height,
              loaded: faces.length,
              inside:
                bounds.x >= 0 &&
                bounds.y >= 0 &&
                bounds.x + bounds.width <= width &&
                bounds.y + bounds.height <= height,
            };
          }, svg);
          assert.ok(info.loaded > 0);
          assert.ok(info.inside);
          for (const label of labels)
            assert.ok(info.text.includes(label), label);
          assert.ok(Math.abs(png.readUInt32BE(16) - info.width * 2) <= 2);
          assert.ok(Math.abs(png.readUInt32BE(20) - info.height * 2) <= 2);
        });
      }
    }
  } finally {
    await browser.close();
  }
});
