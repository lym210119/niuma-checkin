import type { AttendanceStatus } from "./types";

/** 考勤状态展示文案与配色 */
export const statusMeta: Record<
  AttendanceStatus,
  { label: string; className: string }
> = {
  normal: { label: "正常", className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100" },
  late: { label: "迟到", className: "bg-amber-50 text-amber-700 ring-1 ring-amber-100" },
  early_leave: { label: "早退", className: "bg-orange-50 text-orange-700 ring-1 ring-orange-100" },
  absent: { label: "缺勤", className: "bg-red-50 text-red-700 ring-1 ring-red-100" },
  rest: { label: "休息", className: "bg-slate-100 text-slate-600 ring-1 ring-slate-200" },
  holiday: { label: "节假日", className: "bg-violet-50 text-violet-700 ring-1 ring-violet-100" },
};

/** 状态查表，未知状态回退到「休息」，避免渲染时取到 undefined */
export function safeStatusMeta(status: string): { label: string; className: string } {
  return statusMeta[status as AttendanceStatus] ?? statusMeta.rest;
}
