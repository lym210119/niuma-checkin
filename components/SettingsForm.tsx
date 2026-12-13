"use client";

import { useState } from "react";
import type { PayrollRules } from "@/lib/types";

interface Props {
  rules: PayrollRules;
}

export default function SettingsForm({ rules: initial }: Props) {
  const [rules, setRules] = useState<PayrollRules>(initial);
  const [holidaysText, setHolidaysText] = useState(initial.holidays.join("\n"));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  function set<K extends keyof PayrollRules>(key: K, value: PayrollRules[K]) {
    setRules((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const holidays = holidaysText
      .split(/[\n,，]/)
      .map((s) => s.trim())
      .filter(Boolean);
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...rules, holidays }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setMessage({ type: "error", text: data.error ?? "保存失败" });
      return;
    }
    setRules(data.rules);
    setMessage({ type: "ok", text: "规则已保存" });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <Section title="薪资标准">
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

      <Section title="作息与考勤">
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

      <Section title="加班倍率">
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

      <Section title="扣款与奖金">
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

      <Section title="其他">
        <label className="text-sm">
          <span className="mb-1 block text-slate-500">货币符号</span>
          <input
            value={rules.currency}
            onChange={(e) => set("currency", e.target.value)}
            className="w-32 rounded-md border border-slate-200 px-2 py-1.5"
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
            className="w-full rounded-md border border-slate-200 px-2 py-1.5"
          />
        </label>
      </Section>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-brand-600 px-6 py-2.5 font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {saving ? "保存中…" : "保存规则"}
        </button>
        {message && (
          <span className={message.type === "ok" ? "text-green-600" : "text-red-600"}>
            {message.text}
          </span>
        )}
      </div>
    </form>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="mb-4 font-semibold">{title}</h2>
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
        className="w-full rounded-md border border-slate-200 px-2 py-1.5"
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
        className="w-full rounded-md border border-slate-200 px-2 py-1.5"
      />
    </label>
  );
}
