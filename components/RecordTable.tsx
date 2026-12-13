import type { AttendanceRecord } from "@/lib/types";
import { statusMeta } from "@/lib/meta";
import { fmtHours } from "@/lib/format";
import { Inbox } from "lucide-react";

/** 只读打卡记录表 */
export default function RecordTable({ records }: { records: AttendanceRecord[] }) {
  if (records.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl bg-white p-10 text-center text-slate-500 shadow-sm">
        <Inbox className="h-8 w-8 text-slate-300" />
        <span>暂无打卡记录</span>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
      <table className="w-full min-w-[560px] text-sm">
        <thead>
          <tr className="border-b text-left text-slate-500">
            <th className="px-4 py-3">日期</th>
            <th className="px-4 py-3">上班</th>
            <th className="px-4 py-3">下班</th>
            <th className="px-4 py-3">状态</th>
            <th className="px-4 py-3">正常工时</th>
            <th className="px-4 py-3">加班</th>
            <th className="px-4 py-3">备注</th>
          </tr>
        </thead>
        <tbody>
          {records.map((r) => {
            const meta = statusMeta[r.status];
            return (
              <tr key={r.date} className="border-b last:border-0">
                <td className="px-4 py-3 tabular-nums">{r.date}</td>
                <td className="px-4 py-3 tabular-nums">{r.checkIn ?? "--:--"}</td>
                <td className="px-4 py-3 tabular-nums">{r.checkOut ?? "--:--"}</td>
                <td className="px-4 py-3">
                  <span className={`rounded-full px-2.5 py-0.5 text-xs ${meta.className}`}>
                    {meta.label}
                  </span>
                </td>
                <td className="px-4 py-3 tabular-nums">{fmtHours(r.regularHours)}h</td>
                <td className="px-4 py-3 tabular-nums">{fmtHours(r.overtimeHours)}h</td>
                <td className="px-4 py-3 text-slate-500">{r.note || "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
