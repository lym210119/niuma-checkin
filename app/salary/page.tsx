import SalaryView from "@/components/SalaryView";
import { getAllRecords, getRules } from "@/lib/store";
import { summarize } from "@/lib/payroll";
import { recentMonths, todayKey } from "@/lib/dates";

export default function SalaryPage() {
  const month = todayKey().slice(0, 7);
  const rules = getRules();
  const records = Object.values(getAllRecords());
  const summary = summarize(records, rules, month);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">薪资核算</h1>
      <SalaryView initialSummary={summary} rules={rules} months={recentMonths(12)} />
    </div>
  );
}
