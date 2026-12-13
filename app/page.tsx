"use client";

import { useEffect, useState } from "react";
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
      <section>
        <h2 className="mb-3 text-lg font-semibold">最近打卡</h2>
        <RecordTable records={recent} />
      </section>
    </div>
  );
}
