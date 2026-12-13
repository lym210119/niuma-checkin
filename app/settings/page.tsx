import SettingsForm from "@/components/SettingsForm";
import { getRules } from "@/lib/store";

export default function SettingsPage() {
  const rules = getRules();

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">规则设置</h1>
      <SettingsForm rules={rules} />
    </div>
  );
}
