import { Navigate, Route, Routes } from "react-router-dom";
import { authClient } from "@/auth/client";
import ErrorBoundary from "@/components/ErrorBoundary";
import NavBar from "@/components/NavBar";
import AttendancePage from "@/pages/AttendancePage";
import ClockInPage from "@/pages/ClockInPage";
import LoginPage from "@/pages/LoginPage";
import SalaryPage from "@/pages/SalaryPage";
import SettingsPage from "@/pages/SettingsPage";

export default function App() {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-400">
        正在检查登录状态…
      </div>
    );
  }

  return (
    <>
      {/* 氛围背景 */}
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#eef3ff] via-[#f5f7fc] to-[#f7f8fc]" />
        <div className="absolute -top-24 -left-24 h-80 w-80 rounded-full bg-brand-300/25 blur-3xl" />
        <div className="absolute -top-16 right-[-6rem] h-72 w-72 rounded-full bg-indigo-300/25 blur-3xl" />
        <div className="absolute bottom-[-8rem] left-1/3 h-72 w-72 rounded-full bg-violet-200/30 blur-3xl" />
      </div>

      {!session ? (
        <LoginPage />
      ) : (
        <ErrorBoundary>
          <NavBar user={{ name: session.user.name, email: session.user.email }} />
          <main className="mx-auto w-full max-w-5xl px-3 pb-24 pt-5 sm:px-6 sm:pb-10 sm:pt-8">
            <Routes>
              <Route path="/" element={<ClockInPage />} />
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/salary" element={<SalaryPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </ErrorBoundary>
      )}
    </>
  );
}
