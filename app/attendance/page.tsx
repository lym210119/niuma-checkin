import AttendanceManager from "@/components/AttendanceManager";
import { getAllRecords } from "@/lib/store";
import { recentMonths, todayKey } from "@/lib/dates";

export default function AttendancePage() {
  const month = todayKey().slice(0, 7);
  const records = Object.values(getAllRecords())
    .filter((r) => r.date.startsWith(month))
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">考勤记录</h1>
      <AttendanceManager
        initialRecords={records}
        initialMonth={month}
        months={recentMonths(12)}
      />
    </div>
  );
}
