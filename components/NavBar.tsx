"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  Clock,
  ClipboardList,
  Wallet,
  Settings,
} from "lucide-react";

const links = [
  { href: "/", label: "打卡", icon: Clock },
  { href: "/attendance", label: "考勤", icon: ClipboardList },
  { href: "/salary", label: "薪资", icon: Wallet },
  { href: "/settings", label: "设置", icon: Settings },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

export default function NavBar() {
  const pathname = usePathname();

  return (
    <>
      <header className="sticky top-0 z-30 border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-3 py-3 sm:px-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-brand-700">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
              <CalendarCheck2 className="h-5 w-5" />
            </span>
            <span className="text-base sm:text-lg">牛马打卡</span>
          </Link>

          {/* 桌面端顶部导航 */}
          <nav className="hidden gap-1 sm:flex">
            {links.map((l) => {
              const active = isActive(pathname, l.href);
              const Icon = l.icon;
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors ${
                    active
                      ? "bg-brand-50 font-medium text-brand-700"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {l.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* 移动端底部 Tab 栏 */}
      <nav className="pb-safe-bottom fixed inset-x-0 bottom-0 z-30 border-t bg-white sm:hidden">
        <div className="grid grid-cols-4">
          {links.map((l) => {
            const active = isActive(pathname, l.href);
            const Icon = l.icon;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex flex-col items-center gap-0.5 py-2 text-[11px] transition-colors ${
                  active ? "text-brand-700" : "text-slate-500"
                }`}
              >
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
