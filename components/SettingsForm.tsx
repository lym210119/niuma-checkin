"use client";

import { useEffect, useRef, useState } from "react";
import {
  Save,
  Download,
  Upload,
  Banknote,
  Clock,
  TrendingUp,
  Receipt,
  SlidersHorizontal,
} from "lucide-react";
import type { PayrollRules } from "@/lib/types";
import { exportData, getRules, importData, saveRules } from "@/lib/store";

export default function SettingsForm() {
  const [rules, setRules] = useState<PayrollRules>(() => getRules());
  const [holidaysText, setHolidaysText] = useState("");
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const r = getRules();
    setRules(r);
    setHolidaysText(r.holidays.join("\n"));
  }, []);

  function set<K extends keyof PayrollRules>(key: K, value: PayrollRules[K]) {
    setRules((prev) => ({ ...prev, [key]: value }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const holidays = holidaysText
      .split(/[\n,，]/)
      .map((s) => s.trim())
      .filter(Boolean);
    saveRules({ ...rules, holidays });
    setMessage({ type: "ok", text: "规则已保存（仅存于本浏览器）" });
  }

  function downloadBackup() {
    const blob = new Blob([JSON.stringify(exportData(), null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `niuma-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function onImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMessage(null);
    try {
      const text = await file.text();
      importData(text);
      const r = getRules();
      setRules(r);
      setHolidaysText(r.holidays.join("\n"));
      setMessage({ type: "ok", text: "备份已导入" });
    } catch {
      setMessage({ type: "error", text: "导入失败：文件格式不正确" });
    } finally {
      e.target.value = "";
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Section title="薪资标准" icon={Banknote}>
        <NumberField
          label="月基本工资（元）"
          value={rules.monthlyBaseSalary}
          onChange={(v) => set("monthlyBaseSalary", v)}
          step="0.01"
        />
        <NumberField
          label="月计薪天数"
          value={rules.standardWorkdays}
          onChange={(v) => set("standardWorkdays", v)}
          step="0.25"
        />
        <NumberField
          label="标准日工时（小时）"
          value={rules.standardHoursPerDay}
          onChange={(v) => set("standardHoursPerDay", v)}
          step="0.5"
        />
        <NumberField
          label="社保公积金 / 个税等固定月扣除（元）"
          value={rules.fixedDeduction}
          onChange={(v) => set("fixedDeduction", v)}
          step="0.01"
        />
      </Section>

      <Section title="作息与考勤" icon={Clock}>
        <TimeField
          label="上班时间"
          value={rules.workStartTime}
          onChange={(v) => set("workStartTime", v)}
        />
        <TimeField
          label="下班时间"
          value={rules.workEndTime}
          onChange={(v) => set("workEndTime", v)}
        />
        <NumberField
          label="迟到宽限（分钟）"
          value={rules.lateGraceMinutes}
          onChange={(v) => set("lateGraceMinutes", v)}
          step="1"
        />
      </Section>

      <Section title="加班倍率" icon={TrendingUp}>
        <NumberField
          label="工作日加班倍率"
          value={rules.overtimeWeekdayRate}
          onChange={(v) => set("overtimeWeekdayRate", v)}
          step="0.1"
        />
        <NumberField
          label="周末加班倍率"
          value={rules.overtimeWeekendRate}
          onChange={(v) => set("overtimeWeekendRate", v)}
          step="0.1"
        />
        <NumberField
          label="节假日加班倍率"
          value={rules.overtimeHolidayRate}
          onChange={(v) => set("overtimeHolidayRate", v)}
          step="0.1"
        />
      </Section>

      <Section title="扣款与奖金" icon={Receipt}>
        <NumberField
          label="每次迟到 / 早退扣款（元）"
          value={rules.lateDeductionPerTime}
          onChange={(v) => set("lateDeductionPerTime", v)}
          step="0.01"
        />
        <NumberField
          label="缺勤扣款 / 天（元，填 0 按日薪自动计算）"
          value={rules.absentDeductionPerDay}
          onChange={(v) => set("absentDeductionPerDay", v)}
          step="0.01"
        />
        <NumberField
          label="全勤奖（元）"
          value={rules.fullAttendanceBonus}
          onChange={(v) => set("fullAttendanceBonus", v)}
          step="0.01"
        />
      </Section>

      <Section title="其他" icon={SlidersHorizontal}>
        <label className="text-sm">
          <span className="mb-1 block text-slate-500">货币符号</span>
          <input
            value={rules.currency}
            onChange={(e) => set("currency", e.target.value)}
            className="w-full rounded-md border border-slate-200 px-2 py-2.5"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          <span className="mb-1 block text-slate-500">
            法定节假日（每行一个，YYYY-MM-DD）
          </span>
          <textarea
            value={holidaysText}
            onChange={(e) => setHolidaysText(e.target.value)}
            rows={4}
            placeholder={"2026-01-01\n2026-05-01"}
            className="w-full rounded-md border border-slate-200 px-2 py-2.5"
          />
        </label>
      </Section>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <button
          type="submit"
          className="flex items-center justify-center gap-2 rounded-lg bg-brand-600 px-6 py-2.5 font-medium text-white hover:bg-brand-700"
        >
          <Save className="h-4 w-4" />
          保存规则
        </button>
        <button
          type="button"
          onClick={downloadBackup}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" />
          导出备份（JSON）
        </button>
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-5 py-2.5 font-medium text-slate-700 hover:bg-slate-50"
        >
          <Upload className="h-4 w-4" />
          导入备份
        </button>
        <input ref={fileRef} type="file" accept="application/json" hidden onChange={onImportFile} />
        {message && (
          <span className={message.type === "ok" ? "text-green-600" : "text-red-600"}>
            {message.text}
          </span>
        )}
      </div>
    </form>
  );
}

function Section({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
      <h2 className="mb-4 flex items-center gap-2 font-semibold">
        <Icon className="h-4 w-4 text-brand-600" />
        {title}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function NumberField({
  label,
  value,
  onChange,
  step,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step?: string;
}) {
  return (
    <label className="text-sm">
      <span className="mb-1 block text-slate-500">{label}</span>
      <input
        type="number"
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full rounded-md border border-slate-200 px-2 py-2.5"
      />
    </label>
  );
}

function TimeField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="text-sm">
      <span className="mb-1 block text-slate-500">{label}</span>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-slate-200 px-2 py-2.5"
      />
    </label>
  );
}
