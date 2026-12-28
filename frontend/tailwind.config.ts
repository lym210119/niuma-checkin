import type { Config } from "tailwindcss";

const config: Config = {
  // 相对于仓库根目录（pnpm 脚本在此执行）
  content: ["./frontend/index.html", "./frontend/src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#eef4ff",
          100: "#dbe7fe",
          200: "#bfd3fe",
          300: "#93b4fd",
          400: "#608bfa",
          500: "#3b62f2",
          600: "#2546e6",
          700: "#1d36c7",
          800: "#1e30a0",
          900: "#1e2d7f",
        },
      },
      boxShadow: {
        soft: "0 10px 40px -14px rgba(15, 23, 42, 0.18)",
        lift: "0 18px 50px -16px rgba(37, 70, 230, 0.35)",
        glow: "0 0 0 1px rgba(255,255,255,0.08), 0 24px 60px -20px rgba(15,23,42,0.55)",
      },
      borderRadius: {
        "4xl": "2rem",
      },
    },
  },
  plugins: [],
};

export default config;
