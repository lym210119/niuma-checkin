// 构建检查：Hono 入口在 Workers 和 Node 两个目标下均可打包
import { build } from "esbuild";

const shared = {
  bundle: true,
  format: "esm",
  logLevel: "warning",
  target: "es2022",
};

await build({
  ...shared,
  entryPoints: ["src/worker.ts"],
  outfile: "dist/api/worker.js",
  platform: "neutral",
  mainFields: ["browser", "module", "main"],
  conditions: ["workerd", "worker", "browser"],
  external: ["node:*", "cloudflare:*"],
});

await build({
  ...shared,
  entryPoints: ["src/server.ts"],
  outfile: "dist/api/server.js",
  platform: "node",
  packages: "external",
});

console.log("API 构建通过：dist/api/worker.js, dist/api/server.js");
