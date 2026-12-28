import type { AttendanceRecord } from "@shared/types";
import { safeStatusMeta } from "@shared/meta";
import { fmtHours } from "@shared/format";
import { Inbox } from "lucide-react";

/** 只读打卡记录表 */
export default function RecordTable({ records }: { records: AttendanceRecord[] }) {
  if (records.length === 0) {
    return (
      <div className="card flex flex-col items-center gap-3 p-10 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          <Inbox className="h-6 w-6" />
        </span>
        <div>
          <p className="font-medium text-slate-700">暂无打卡记录</p>
          <p className="mt-0.5 text-sm text-slate-400">完成今天的上班打卡后，记录会显示在这里</p>
        </div>
      </div>
    );
  }

  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/60">
            <th className="th">日期</th>
            <th className="th">上班</th>
            <th className="th">下班</th>
            <th className="th">状态</th>
            <th className="th">正常工时</th>
            <th className="th">加班</th>
            <th className="th">备注</th>
          </tr>
        </thead>
        <tbody>
          {records.map((r) => {
            const meta = safeStatusMeta(r.status);
            return (
              <tr key={r.date} className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50/60">
                <td className="td tabular-nums">{r.date}</td>
                <td className="td tabular-nums">{r.checkIn ?? "--:--"}</td>
                <td className="td tabular-nums">{r.checkOut ?? "--:--"}</td>
                <td className="td">
                  <span className={`chip ${meta.className}`}>{meta.label}</span>
                </td>
                <td className="td tabular-nums">{fmtHours(r.regularHours)}h</td>
                <td className="td tabular-nums">{fmtHours(r.overtimeHours)}h</td>
                <td className="td text-slate-500">{r.note || "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
