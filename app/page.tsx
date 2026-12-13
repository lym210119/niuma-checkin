"use client";

import { useEffect, useState } from "react";
import { History } from "lucide-react";
import ClockInPanel from "@/components/ClockInPanel";
import RecordTable from "@/components/RecordTable";
import { getAllRecords } from "@/lib/store";
import type { AttendanceRecord } from "@/lib/types";

export default function HomePage() {
  const [recent, setRecent] = useState<AttendanceRecord[]>([]);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    setRecent(
      Object.values(getAllRecords())
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 7),
    );
  }, [tick]);

  return (
    <div className="space-y-6">
      <ClockInPanel onChanged={() => setTick((t) => t + 1)} />
      <section className="space-y-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <History className="h-4 w-4" />
          </span>
          <h2 className="text-lg font-semibold tracking-tight">最近打卡</h2>
        </div>
        <RecordTable records={recent} />
      </section>
    </div>
  );
}
