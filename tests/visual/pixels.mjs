// Runs in offline Chromium. Keep comparison and diff at source resolution.
export async function comparePixels(images) {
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

  const plane = document.createElement("canvas");
  plane.width = width;
  plane.height = height;
  const paint = plane.getContext("2d", { willReadFrequently: true });
  const [before, after] = panels.map((image) => {
    paint.clearRect(0, 0, width, height);
    paint.drawImage(image, 0, 0);
    return paint.getImageData(0, 0, width, height).data;
  });
  const map = paint.createImageData(width, height);
  let changed = 0;
  for (let i = 0; i < before.length; i += 4) {
    const delta = Math.max(
      ...[0, 1, 2, 3].map((c) => Math.abs(before[i + c] - after[i + c])),
    );
    map.data[i + 3] = 255;
    if (!delta) {
      map.data.fill(255, i, i + 3);
      continue;
    }
    changed++;
    const removed = before[i] < after[i];
    map.data[i] = removed ? 225 : 0;
    map.data[i + 1] = removed ? 45 : 106;
    map.data[i + 2] = removed ? 70 : 190;
  }
  paint.putImageData(map, 0, 0);
  return {
    changed,
    width,
    height,
    resized: panels.some((p) => p.width !== width || p.height !== height),
    comparison: canvas.toDataURL().split(",")[1],
    diff: plane.toDataURL().split(",")[1],
  };
}
