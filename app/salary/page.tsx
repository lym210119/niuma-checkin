"use client";

import { Wallet } from "lucide-react";
import SalaryView from "@/components/SalaryView";
import PageHeader from "@/components/PageHeader";

export default function SalaryPage() {
  return (
    <div className="space-y-4">
      <PageHeader icon={Wallet} title="薪资核算" subtitle="月度出勤、工时、加班与实发工资汇总" />
      <SalaryView />
    </div>
  );
}
