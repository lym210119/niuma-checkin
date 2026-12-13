"use client";

import { useEffect, useState } from "react";
import AttendanceManager from "@/components/AttendanceManager";
import { getAllRecords } from "@/lib/store";
import { currentMonthKey } from "@/lib/dates";

export default function AttendancePage() {
  const [months, setMonths] = useState<string[]>([currentMonthKey()]);

  useEffect(() => {
    const set = new Set<string>(Object.values(getAllRecords()).map((r) => r.date.slice(0, 7)));
    set.add(currentMonthKey());
    setMonths(Array.from(set).sort().reverse());
  }, []);

  return (
    <div>
      <h1 className="mb-4 text-xl font-bold">考勤记录</h1>
      <AttendanceManager initialMonth={months[0]} months={months} />
    </div>
  );
}
