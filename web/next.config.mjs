import path from "node:path";
export default {
  devIndicators: false,
  output: "export",
  turbopack: { root: path.resolve("..") },
  typescript: { tsconfigPath: "tsconfig.json" },
};
