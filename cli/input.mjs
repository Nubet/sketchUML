import { constants, openSync, closeSync, fstatSync, readSync } from "node:fs";
import { maxBytes } from "../src/plantuml/source.ts";
export function readSource(input, onIdentity = () => {}) {
  const fd =
    input === "-"
      ? 0
      : openSync(input, constants.O_RDONLY | constants.O_NONBLOCK);
  try {
    if (input !== "-") {
      const file = fstatSync(fd);
      if (!file.isFile() || file.size > maxBytes)
        throw Error("Expected a regular file of at most 32 KiB.");
      onIdentity({ dev: file.dev, ino: file.ino });
    }
    const buffer = Buffer.alloc(maxBytes + 1);
    let length = 0;
    while (length < buffer.length) {
      const count = readSync(fd, buffer, length, buffer.length - length, null);
      if (!count) return buffer.toString("utf8", 0, length);
      length += count;
      if (length > maxBytes) throw Error("Source must be at most 32 KiB.");
    }
  } finally {
    if (input !== "-") closeSync(fd);
  }
}
