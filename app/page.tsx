import ClockInPanel from "@/components/ClockInPanel";
import RecordTable from "@/components/RecordTable";
import { getAllRecords, getRecord, getRules } from "@/lib/store";
import { todayKey } from "@/lib/dates";

export default function HomePage() {
  const rules = getRules();
  const record = getRecord(todayKey());
  const recent = Object.values(getAllRecords())
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7);

  return (
    <div className="space-y-6">
      <ClockInPanel record={record} rules={rules} />
      <section>
        <h2 className="mb-3 text-lg font-semibold">最近打卡</h2>
        <RecordTable records={recent} />
      </section>
    </div>
  );
}
