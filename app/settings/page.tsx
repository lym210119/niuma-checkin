"use client";

import SettingsForm from "@/components/SettingsForm";

export default function SettingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">规则设置</h1>
      <SettingsForm />
    </div>
  );
}
