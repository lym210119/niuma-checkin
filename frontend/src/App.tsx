import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { authClient } from "@/auth/client";
import ErrorBoundary from "@/components/ErrorBoundary";
import NavBar from "@/components/NavBar";
import SyncNoticeBanner from "@/components/SyncNotice";
import { DataProviderScope, type DataMode } from "@/data/context";
import { createHttpProvider } from "@/data/http";
import { createLocalProvider } from "@/data/local";
import AttendancePage from "@/pages/AttendancePage";
import ClockInPage from "@/pages/ClockInPage";
import LandingPage from "@/pages/LandingPage";
import LoginPage from "@/pages/LoginPage";
import SalaryPage from "@/pages/SalaryPage";
import SettingsPage from "@/pages/SettingsPage";
import type { DataProvider } from "@/data/provider";

// 两个数据实现各只创建一次：本地实现在方法调用时才访问 localStorage
const providers: Record<DataMode, DataProvider> = {
  local: createLocalProvider(),
  cloud: createHttpProvider(),
};

export default function App() {
  const { data: session, isPending } = authClient.useSession();
  const { pathname } = useLocation();

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-400">
        正在检查登录状态…
      </div>
    );
  }

  const mode: DataMode = session ? "cloud" : "local";
  const isLoginRoute = pathname === "/login";
  const isLandingRoute = pathname === "/landing";

  return (
    <>
      {/* 氛围背景 */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#eef3ff] via-[#f5f7fc] to-[#f7f8fc]" />
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-brand-300/25 blur-3xl" />
        <div className="absolute -top-16 right-[-6rem] h-72 w-72 rounded-full bg-indigo-300/25 blur-3xl" />
        <div className="absolute bottom-[-8rem] left-1/3 h-72 w-72 rounded-full bg-violet-200/30 blur-3xl" />
      </div>

      {isLoginRoute ? (
        session ? (
          <Navigate to="/" replace />
        ) : (
          <ErrorBoundary>
            <LoginPage />
          </ErrorBoundary>
        )
      ) : isLandingRoute ? (
        <ErrorBoundary>
          <LandingPage />
        </ErrorBoundary>
      ) : (
        // key 随登录状态切换，强制页面重新加载对应数据源的数据
        <DataProviderScope key={mode} mode={mode} provider={providers[mode]}>
          <ErrorBoundary>
            <NavBar
              user={session ? { name: session.user.name, email: session.user.email } : null}
            />
            <main className="mx-auto w-full max-w-5xl px-3 pb-24 pt-5 sm:px-6 sm:pb-10 sm:pt-8">
              <SyncNoticeBanner />
              <Routes>
                <Route path="/" element={<ClockInPage />} />
                <Route path="/attendance" element={<AttendancePage />} />
                <Route path="/salary" element={<SalaryPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
          </ErrorBoundary>
        </DataProviderScope>
      )}
    </>
  );
}
