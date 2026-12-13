"use client";

import { useState } from "react";
import type { PayrollRules, PayrollSummary } from "@/lib/types";
import { fmtMoney, fmtHours } from "@/lib/format";

interface Props {
  initialSummary: PayrollSummary;
  rules: PayrollRules;
  months: string[];
}

export default function SalaryView({ initialSummary, rules, months }: Props) {
  const [summary, setSummary] = useState(initialSummary);
  const [month, setMonth] = useState(initialSummary.month);
  const [loading, setLoading] = useState(false);
  const currency = rules.currency;

  async function changeMonth(m: string) {
    setMonth(m);
    setLoading(true);
    const res = await fetch(`/api/salary?month=${m}`);
    const data = await res.json();
    setSummary(data.summary);
    setLoading(false);
  }

  const b = summary.breakdown;
  const h = summary.headcount;
  const hrs = summary.hours;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <select
          value={month}
          onChange={(e) => changeMonth(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          {months.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        {loading && <span className="text-sm text-slate-500">计算中…</span>}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-white p-6 shadow-sm">
          <div className="text-sm text-slate-500">应发工资</div>
          <div className="mt-2 text-3xl font-bold">{fmtMoney(b.grossPay, currency)}</div>
        </div>
        <div className="rounded-2xl bg-brand-700 p-6 text-white shadow-sm">
          <div className="text-sm text-brand-100">实发工资</div>
          <div className="mt-2 text-3xl font-bold">{fmtMoney(b.netPay, currency)}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="出勤天数" value={`${h.presentDays} 天`} />
        <Stat label="缺勤天数" value={`${h.absentDays} 天`} />
        <Stat label="迟到 / 早退" value={`${h.lateCount} / ${h.earlyLeaveCount} 次`} />
        <Stat label="正常工时" value={`${fmtHours(hrs.regular)} h`} />
        <Stat label="工作日加班" value={`${fmtHours(hrs.weekdayOvertime)} h`} />
        <Stat label="周末加班" value={`${fmtHours(hrs.weekendOvertime)} h`} />
        <Stat label="节假日加班" value={`${fmtHours(hrs.holidayOvertime)} h`} />
        <Stat label="时薪 / 日薪" value={`${fmtMoney(summary.rates.hourlyRate, currency)} / ${fmtMoney(summary.rates.dayRate, currency)}`} />
      </div>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="w-full text-sm">
          <tbody>
            <Row label="基本工资" value={fmtMoney(b.baseSalary, currency)} />
            <Row label="加班费" value={`+ ${fmtMoney(b.overtimePay, currency)}`} />
            <Row label="全勤奖" value={b.fullAttendanceBonus > 0 ? `+ ${fmtMoney(b.fullAttendanceBonus, currency)}` : "—"} />
            <Row label="缺勤扣款" value={`- ${fmtMoney(b.absentDeduction, currency)}`} negative />
            <Row label="迟到 / 早退扣款" value={`- ${fmtMoney(b.attendanceDeduction, currency)}`} negative />
            <Row label="社保公积金 / 个税等固定扣除" value={`- ${fmtMoney(b.fixedDeduction, currency)}`} negative />
            <Row label="应发合计" value={fmtMoney(b.grossPay, currency)} strong />
            <Row label="实发合计" value={fmtMoney(b.netPay, currency)} strong highlight />
          </tbody>
        </table>
      </div>

      <p className="text-xs text-slate-400">
        说明：加班费 = 时薪 × 加班时长 × 对应倍率；全勤奖需无迟到、早退、缺勤方可获得；核算口径可在「规则设置」中调整。
      </p>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm">
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-lg font-semibold tabular-nums">{value}</div>
    </div>
  );
}

function Row({
  label,
  value,
  negative,
  strong,
  highlight,
}: {
  label: string;
  value: string;
  negative?: boolean;
  strong?: boolean;
  highlight?: boolean;
}) {
  return (
    <tr className={`border-b last:border-0 ${highlight ? "bg-brand-50" : ""}`}>
      <td className="px-4 py-3 text-slate-600">{label}</td>
      <td
        className={`px-4 py-3 text-right tabular-nums ${
          negative ? "text-red-600" : strong ? "font-semibold" : ""
        }`}
      >
        {value}
      </td>
    </tr>
  );
}
