import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CalendarDays,
  Clock,
  Briefcase,
  UserX,
  Wallet,
  CalendarRange,
  ChevronDown,
} from "lucide-react";
import type { AttendanceRecord, PayrollRules, PayrollSummary } from "@shared/types";
import { currentMonthKey, recentMonths } from "@shared/dates";
import { fmtHours, fmtMoney } from "@shared/format";
import { errorMessage } from "@/data/http";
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

const summaryClass =
  "flex cursor-pointer list-none items-center justify-between gap-3 p-4 sm:p-5 [&::-webkit-details-marker]:hidden";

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
        if (!cancelled) setError(errorMessage(e, "加载工资数据失败"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [month, api]);

  const monthRecords = useMemo(
    () => records.filter((r) => r.date.startsWith(month)),
    [records, month],
  );

  const overtimeDays = useMemo(
    () => monthRecords.filter((r) => r.overtimeHours > 0),
    [monthRecords],
  );

  const monthPicker = (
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
  );

  let body: ReactNode;

  if (loading && !summary) {
    body = <div className="card p-8 text-center text-sm text-slate-400">加载中…</div>;
  } else if (error && !summary) {
    body = <div className="card p-8 text-center text-sm text-red-600">{error}</div>;
  } else if (!summary || !rules) {
    body = <div className="card p-8 text-center text-sm text-slate-400">暂无工资数据</div>;
  } else if (monthRecords.length === 0) {
    body = (
      <div className="card p-8 text-center">
        <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <Wallet className="h-5 w-5" />
        </span>
        <div className="mt-3 text-base font-semibold">这个月还没有记录</div>
        <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
          去首页打一次卡，或到考勤页补录后，这里会算出这个月的实发工资。
        </p>
      </div>
    );
  } else {
    const currency = rules.currency;
    const netPayText = fmtMoney(summary.breakdown.netPay, currency);
    const totalOvertime =
      summary.hours.weekdayOvertime +
      summary.hours.weekendOvertime +
      summary.hours.holidayOvertime;

    const cards = [
      { label: "出勤天数", value: `${summary.headcount.presentDays} 天`, icon: CalendarDays, tone: chipTone.brand },
      { label: "正常工时", value: `${fmtHours(summary.hours.regular)} h`, icon: Clock, tone: chipTone.sky },
      { label: "加班时长", value: `${fmtHours(totalOvertime)} h`, icon: Briefcase, tone: chipTone.violet },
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

    body = (
      <>
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 to-indigo-600 p-5 text-white shadow-lift sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-white/80">本月预计实发工资</span>
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs tabular-nums">{month}</span>
          </div>
          <div className="mt-2 break-all text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
            {netPayText}
          </div>
          <p className="mt-3 text-sm text-white/90">
            本月已记 {monthRecords.length} 天，加班 {fmtHours(totalOvertime)} 小时，预计实发 {netPayText}。
          </p>
          <p className="mt-1 text-xs text-white/70">按当前工资规则估算，实际以单位发放为准。</p>
        </div>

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

        <details className="card group overflow-hidden">
          <summary className={summaryClass}>
            <span className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <Wallet className="h-4 w-4" />
              </span>
              工资明细
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-4 pb-4 sm:px-5 sm:pb-5">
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
            <div className="mt-2 flex justify-between text-sm font-semibold">
              <span>实发工资</span>
              <span className="tabular-nums">{netPayText}</span>
            </div>
          </div>
        </details>

        <details className="card group overflow-hidden">
          <summary className={summaryClass}>
            <span className="flex items-center gap-2.5 text-base font-semibold tracking-tight">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
                <Briefcase className="h-4 w-4" />
              </span>
              加班明细
              <span className="text-xs font-normal text-slate-400">{overtimeDays.length} 天</span>
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
          </summary>
          <div className="px-4 pb-4 sm:px-5 sm:pb-5">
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
        </details>
      </>
    );
  }

  return (
    <div className="space-y-4">
      {monthPicker}
      {error && <p className="text-sm text-red-600">{error}</p>}
      {body}
    </div>
  );
}
