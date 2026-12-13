"use client";

import { useEffect, useState } from "react";
import { ClipboardList } from "lucide-react";
import AttendanceManager from "@/components/AttendanceManager";
import PageHeader from "@/components/PageHeader";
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
      <PageHeader icon={ClipboardList} title="考勤记录" subtitle="按月查看与维护每日打卡明细" />
      <AttendanceManager initialMonth={months[0]} months={months} />
    </div>
  );
}
