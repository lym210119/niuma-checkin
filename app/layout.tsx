import type { Metadata, Viewport } from "next";
import "./globals.css";
import NavBar from "@/components/NavBar";

export const metadata: Metadata = {
  title: "牛马打卡 · 个人考勤与薪资核算",
  description: "个人考勤打卡、加班统计与月度薪资核算系统",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <NavBar />
        <main className="mx-auto w-full max-w-5xl px-3 pb-24 pt-4 sm:px-4 sm:pb-6 sm:pt-6">
          {children}
        </main>
      </body>
    </html>
  );
}
