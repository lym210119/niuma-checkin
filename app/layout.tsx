import type { Metadata, Viewport } from "next";
import "./globals.css";
import NavBar from "@/components/NavBar";
import ErrorBoundary from "@/components/ErrorBoundary";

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
      <body className="min-h-screen text-slate-900">
        {/* 氛围背景 */}
        <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-[#eef3ff] via-[#f5f7fc] to-[#f7f8fc]" />
          <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-brand-300/25 blur-3xl" />
          <div className="absolute -top-16 right-[-6rem] h-72 w-72 rounded-full bg-indigo-300/25 blur-3xl" />
          <div className="absolute bottom-[-8rem] left-1/3 h-72 w-72 rounded-full bg-violet-200/30 blur-3xl" />
        </div>
        <ErrorBoundary>
          <NavBar />
          <main className="mx-auto w-full max-w-5xl px-3 pb-24 pt-5 sm:px-6 sm:pb-10 sm:pt-8">
            {children}
          </main>
        </ErrorBoundary>
      </body>
    </html>
  );
}
