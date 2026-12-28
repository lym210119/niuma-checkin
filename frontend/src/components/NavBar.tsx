import { Link, useLocation } from "react-router-dom";
import {
  CalendarCheck2,
  ClipboardList,
  Clock,
  Cloud,
  LogOut,
  Settings,
  Wallet,
} from "lucide-react";
import { authClient } from "@/auth/client";

const links = [
  { href: "/", label: "打卡", icon: Clock },
  { href: "/attendance", label: "考勤", icon: ClipboardList },
  { href: "/salary", label: "薪资", icon: Wallet },
  { href: "/settings", label: "设置", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export default function NavBar({ user }: { user: { name: string; email: string } | null }) {
  const { pathname } = useLocation();

  async function signOut() {
    await authClient.signOut();
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200/60 bg-white/70 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-3 py-3 sm:px-6">
          <Link to="/" className="group flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-indigo-600 text-white shadow-lift transition group-hover:scale-105">
              <CalendarCheck2 className="h-5 w-5" />
            </span>
            <span className="flex flex-col leading-none">
              <span className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                牛马打卡
              </span>
              <span className="hidden text-[10px] font-medium tracking-widest text-slate-400 sm:block">
                ATTENDANCE · PAYROLL
              </span>
            </span>
          </Link>

          {/* 桌面端顶部导航 */}
          <nav className="hidden items-center gap-1 rounded-full border border-slate-200/70 bg-white/60 p-1 sm:flex">
            {links.map((l) => {
              const active = isActive(pathname, l.href);
              const Icon = l.icon;
              return (
                <Link
                  key={l.href}
                  to={l.href}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm transition-all ${
                    active
                      ? "bg-brand-600 font-medium text-white shadow-lift"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {l.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <span
                  className="hidden max-w-[10rem] truncate text-xs text-slate-500 sm:block"
                  title={user.email}
                >
                  {user.name || user.email}
                </span>
                <button
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-50"
                  title="退出登录"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">退出</span>
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-1 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1.5 text-xs font-medium text-brand-700 transition hover:bg-brand-100"
                title="当前为本地模式，登录后把本机数据合并到云端账号"
              >
                <Cloud className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">本地模式 · 登录同步</span>
                <span className="sm:hidden">登录同步</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* 移动端底部 Tab 栏 */}
      <nav className="pb-safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/70 bg-white/85 backdrop-blur-xl sm:hidden">
        <div className="grid grid-cols-4">
          {links.map((l) => {
            const active = isActive(pathname, l.href);
            const Icon = l.icon;
            return (
              <Link
                key={l.href}
                to={l.href}
                className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] transition-colors ${
                  active ? "font-medium text-brand-700" : "text-slate-500"
                }`}
              >
                {active && (
                  <span className="absolute top-0 h-0.5 w-8 rounded-full bg-brand-600" />
                )}
                <Icon className="h-5 w-5" />
                {l.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
