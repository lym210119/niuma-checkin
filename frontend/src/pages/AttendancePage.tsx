import { ClipboardList } from "lucide-react";
import AttendanceManager from "@/components/AttendanceManager";
import PageHeader from "@/components/PageHeader";

export default function AttendancePage() {
  return (
    <div>
      <PageHeader icon={ClipboardList} title="考勤记录" subtitle="按月查看与维护每日打卡明细" />
      <AttendanceManager />
    </div>
  );
}
