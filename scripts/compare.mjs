import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { chromium } from "playwright-core";

const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ offline: true });
  for (const name of readdirSync("examples")) {
    const dir = "examples/" + name;
    if (!existsSync(dir + "/before.png")) continue;
    const images = ["before", "sketch"].map((file) =>
      readFileSync(dir + "/" + file + ".png", "base64"),
    );
    const png = await page.evaluate(async (images) => {
      const panels = await Promise.all(
        images.map(async (data) => {
          const image = new Image();
          image.src = "data:image/png;base64," + data;
          await image.decode();
          return image;
        }),
      );
      const width = Math.max(...panels.map((image) => image.width));
      const height = Math.max(...panels.map((image) => image.height));
      const stack = width > height * 1.6;
      const canvas = document.createElement("canvas");
      canvas.width = (width + 32) * (stack ? 1 : 2);
      canvas.height = (height + 104) * (stack ? 2 : 1);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#eef1f4";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      panels.forEach((image, i) => {
        const x = stack ? 0 : i * (width + 32),
          y = stack ? i * (height + 104) : 0;
        ctx.font = "bold 30px Arial";
        ctx.fillStyle = i ? "#006857" : "#425064";
        ctx.fillText(i ? "PO" : "PRZED", x + 28, y + 48);
        ctx.fillStyle = "white";
        ctx.fillRect(x + 16, y + 72, width, height);
        ctx.drawImage(
          image,
          x + 16 + Math.floor((width - image.width) / 2),
          y + 72 + Math.floor((height - image.height) / 2),
        );
      });
      return canvas.toDataURL().split(",")[1];
    }, images);
    writeFileSync(dir + "/comparison.png", Buffer.from(png, "base64"));
  }
} finally {
  await browser.close();
}
