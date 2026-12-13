"use client";

import { useEffect, useMemo, useState } from "react";
import type { AttendanceRecord, PayrollRules } from "@/lib/types";
import { getAllRecords, getRules } from "@/lib/store";
import { summarize } from "@/lib/payroll";
import { currentMonthKey, recentMonths } from "@/lib/dates";
import { fmtMoney } from "@/lib/format";

const DAY_TYPE_LABEL: Record<string, string> = {
  weekday: "工作日",
  weekend: "周末",
  holiday: "节假日",
};

export default function SalaryView() {
  const [month, setMonth] = useState(currentMonthKey());
  const [rules, setRules] = useState<PayrollRules>(() => getRules());
  const [records, setRecords] = useState<AttendanceRecord[]>([]);

  useEffect(() => {
    setRules(getRules());
    setRecords(Object.values(getAllRecords()));
  }, [month]);

  const months = useMemo(() => {
    const set = new Set<string>(records.map((r) => r.date.slice(0, 7)));
    recentMonths(12).forEach((m) => set.add(m));
    return Array.from(set).sort().reverse();
  }, [records]);

  const summary = useMemo(
    () => summarize(records, rules, month),
    [records, rules, month],
  );

  const currency = rules.currency;
  const overtimeDays = records.filter(
    (r) => r.date.startsWith(month) && r.overtimeHours > 0,
  );

  const cards = [
    { label: "出勤天数", value: `${summary.headcount.presentDays} 天` },
    { label: "正常工时", value: `${summary.hours.regular.toFixed(1)} h` },
    {
      label: "加班时长",
      value: `${(
        summary.hours.weekdayOvertime +
        summary.hours.weekendOvertime +
        summary.hours.holidayOvertime
      ).toFixed(1)} h`,
    },
    { label: "缺勤天数", value: `${summary.headcount.absentDays} 天` },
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
      <div className="flex justify-between">
        <select
          value={month}
          onChange={(e) => setMonth(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          {months.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-2xl bg-white p-4 shadow-sm">
            <div className="text-xs text-slate-500">{c.label}</div>
            <div className="mt-1 text-xl font-semibold">{c.value}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-semibold">薪资明细</h2>
        <dl className="space-y-2">
          {rows.map((r) => (
            <div key={r.label} className="flex justify-between text-sm">
              <dt className="text-slate-600">{r.label}</dt>
              <dd className="tabular-nums">{fmtMoney(r.value, currency)}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex justify-between border-t pt-3 text-sm">
          <span className="text-slate-600">应发合计</span>
          <span className="tabular-nums">{fmtMoney(summary.breakdown.grossPay, currency)}</span>
        </div>
        <div className="flex justify-between border-t pt-3 text-lg font-semibold">
          <span>实发工资</span>
          <span className="text-brand-700">{fmtMoney(summary.breakdown.netPay, currency)}</span>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="mb-3 text-base font-semibold">加班明细</h2>
        {overtimeDays.length === 0 ? (
          <p className="text-sm text-slate-500">本月暂无加班记录</p>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-slate-500">
                <th className="py-2">日期</th>
                <th className="py-2">类型</th>
                <th className="py-2 text-right">时长(h)</th>
              </tr>
            </thead>
            <tbody>
              {overtimeDays.map((o) => (
                <tr key={o.date} className="border-b last:border-0">
                  <td className="py-2 tabular-nums">{o.date}</td>
                  <td className="py-2">{DAY_TYPE_LABEL[o.overtimeType ?? "weekday"]}</td>
                  <td className="py-2 text-right tabular-nums">{o.overtimeHours.toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
