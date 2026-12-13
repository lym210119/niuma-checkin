"use client";

import { Settings } from "lucide-react";
import SettingsForm from "@/components/SettingsForm";
import PageHeader from "@/components/PageHeader";

export default function SettingsPage() {
  return (
    <div className="space-y-4">
      <PageHeader icon={Settings} title="规则设置" subtitle="配置薪资口径、作息考勤与备份恢复" />
      <SettingsForm />
    </div>
  );
}
