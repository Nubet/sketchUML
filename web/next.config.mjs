import path from "node:path";
export default {
  devIndicators: false,
  turbopack: { root: path.resolve("..") },
  typescript: { tsconfigPath: "tsconfig.json" },
};
