import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const frontendRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  root: frontendRoot,
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "@shared": fileURLToPath(new URL("../src/lib", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // 本地开发把 /api 代理到 Node 后端（src/server.ts，默认 3000；可用 API_PROXY_TARGET 覆盖）
    proxy: {
      "/api": process.env.API_PROXY_TARGET ?? "http://localhost:3000",
    },
  },
  build: {
    // 静态产物，可直接部署到 Cloudflare Pages 或任意 CDN / Nginx
    outDir: fileURLToPath(new URL("../dist/frontend", import.meta.url)),
    emptyOutDir: true,
  },
});
