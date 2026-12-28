import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock,
  Briefcase,
  UserX,
  Wallet,
  CalendarRange,
} from "lucide-react";
import type { AttendanceRecord, PayrollRules, PayrollSummary } from "@shared/types";
import { currentMonthKey, recentMonths } from "@shared/dates";
import { fmtMoney } from "@shared/format";
import { errorMessage } from "@/api/client";
import { useData } from "@/data/context";

const DAY_TYPE_LABEL: Record<string, string> = {
  weekday: "工作日",
  weekend: "周末",
  holiday: "节假日",
};

const chipTone = {
  brand: "bg-brand-50 text-brand-600",
  sky: "bg-sky-50 text-sky-600",
  violet: "bg-violet-50 text-violet-600",
  rose: "bg-rose-50 text-rose-600",
};

export default function SalaryView() {
  const api = useData();
  const [month, setMonth] = useState(currentMonthKey());
  const [months, setMonths] = useState<string[]>(() => recentMonths(12).reverse());
  const [rules, setRules] = useState<PayrollRules | null>(null);
  const [summary, setSummary] = useState<PayrollSummary | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .listMonths()
      .then((list) => {
        if (cancelled) return;
        const set = new Set<string>([...list, ...recentMonths(12), currentMonthKey()]);
        setMonths(Array.from(set).sort().reverse());
      })
      .catch(() => {
        // 月份下拉回退到最近 12 个月，不影响核算
      });
    return () => {
      cancelled = true;
    };
  }, [api]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([api.getSalary(month), api.listRecords(month), api.getRules()])
      .then(([nextSummary, nextRecords, nextRules]) => {
        if (cancelled) return;
        setSummary(nextSummary);
        setRecords(nextRecords);
        setRules(nextRules);
        setError(null);
      })
      .catch((e) => {
        if (!cancelled) setError(errorMessage(e, "加载薪资数据失败"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [month, api]);

  const overtimeDays = useMemo(
    () => records.filter((r) => r.date.startsWith(month) && r.overtimeHours > 0),
    [records, month],
  );

  if (loading && !summary) {
    return <div className="card p-8 text-center text-sm text-slate-400">加载中…</div>;
  }

  if (error && !summary) {
    return (
      <div className="card p-8 text-center text-sm text-red-600">{error}</div>
    );
  }

  if (!summary || !rules) {
    return <div className="card p-8 text-center text-sm text-slate-400">暂无薪资数据</div>;
  }

  const currency = rules.currency;

  const cards = [
    { label: "出勤天数", value: `${summary.headcount.presentDays} 天`, icon: CalendarDays, tone: chipTone.brand },
    { label: "正常工时", value: `${summary.hours.regular.toFixed(1)} h`, icon: Clock, tone: chipTone.sky },
    {
      label: "加班时长",
      value: `${(
        summary.hours.weekdayOvertime +
        summary.hours.weekendOvertime +
        summary.hours.holidayOvertime
      ).toFixed(1)} h`,
      icon: Briefcase,
      tone: chipTone.violet,
    },
    { label: "缺勤天数", value: `${summary.headcount.absentDays} 天`, icon: UserX, tone: chipTone.rose },
  ];

  const rows = [
    { label: "基本工资", value: summary.breakdown.baseSalary },
    {
      label: `加班费（工作日 ${rules.overtimeWeekdayRate} / 周末 ${rules.overtimeWeekendRate} / 节假日 ${rules.overtimeHolidayRate} 倍）`,
      value: summary.breakdown.overtimePay,
    },
    { label: "全勤奖", value: summary.breakdown.fullAttendanceBonus },
    { label: "缺勤扣款", value: -summary.breakdown.absentDeduction },
    { label: "迟到/早退扣款", value: -summary.breakdown.attendanceDeduction },
    { label: "固定扣除", value: -summary.breakdown.fixedDeduction },
  ];

  return (
    <div className="space-y-4">
      <div className="relative max-w-xs">
        <CalendarRange className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <select
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="input w-full pl-9"
        >
          {months.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="card p-4">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${c.tone}`}>
                <Icon className="h-5 w-5" />
              </span>
              <div className="mt-3 text-xs text-slate-500">{c.label}</div>
              <div className="mt-0.5 text-lg font-semibold tabular-nums sm:text-xl">{c.value}</div>
            </div>
          );
        })}
      </div>

      <div className="card p-4 sm:p-5">
        <h2 className="mb-4 flex items-center gap-2.5 text-base font-semibold tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <Wallet className="h-4 w-4" />
          </span>
          薪资明细
        </h2>
        <dl className="space-y-3">
          {rows.map((r) => (
            <div key={r.label} className="flex items-start justify-between gap-3 text-sm">
              <dt className="text-slate-600">{r.label}</dt>
              <dd className="shrink-0 tabular-nums">{fmtMoney(r.value, currency)}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex justify-between border-t border-slate-100 pt-3 text-sm">
          <span className="text-slate-600">应发合计</span>
          <span className="tabular-nums">{fmtMoney(summary.breakdown.grossPay, currency)}</span>
        </div>
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-gradient-to-r from-brand-600 to-indigo-600 px-4 py-3.5 text-white shadow-lift">
          <span className="font-medium">实发工资</span>
          <span className="text-xl font-bold tabular-nums">
            {fmtMoney(summary.breakdown.netPay, currency)}
          </span>
        </div>
      </div>

      <div className="card p-4 sm:p-5">
        <h2 className="mb-3 flex items-center gap-2.5 text-base font-semibold tracking-tight">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
            <Briefcase className="h-4 w-4" />
          </span>
          加班明细
        </h2>
        {overtimeDays.length === 0 ? (
          <p className="text-sm text-slate-400">本月暂无加班记录</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[360px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-slate-500">
                  <th className="th">日期</th>
                  <th className="th">类型</th>
                  <th className="th text-right">时长(h)</th>
                </tr>
              </thead>
              <tbody>
                {overtimeDays.map((o) => (
                  <tr key={o.date} className="border-b border-slate-100 last:border-0">
                    <td className="td tabular-nums">{o.date}</td>
                    <td className="td">{DAY_TYPE_LABEL[o.overtimeType ?? "weekday"]}</td>
                    <td className="td text-right tabular-nums">{o.overtimeHours.toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
