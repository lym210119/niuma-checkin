import type { AttendanceStatus } from "./types";

/** 考勤状态展示文案与配色 */
export const statusMeta: Record<
  AttendanceStatus,
  { label: string; className: string }
> = {
  normal: { label: "正常", className: "bg-green-100 text-green-700" },
  late: { label: "迟到", className: "bg-amber-100 text-amber-700" },
  early_leave: { label: "早退", className: "bg-orange-100 text-orange-700" },
  absent: { label: "缺勤", className: "bg-red-100 text-red-700" },
  rest: { label: "休息", className: "bg-slate-100 text-slate-600" },
  holiday: { label: "节假日", className: "bg-purple-100 text-purple-700" },
};
