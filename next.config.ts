import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // 纯前端单机版：构建为静态站点，产物输出到 out/，可部署到任意静态托管
  output: "export",
};

export default nextConfig;
