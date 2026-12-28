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
import type { PayrollRules } from "@shared/types";
import { defaultRules } from "@shared/defaults";
import { errorMessage } from "@/api/client";
import { useData, useDataMode } from "@/data/context";

const tone = {
  brand: "bg-brand-50 text-brand-600",
  sky: "bg-sky-50 text-sky-600",
  violet: "bg-violet-50 text-violet-600",
  rose: "bg-rose-50 text-rose-600",
  slate: "bg-slate-100 text-slate-600",
};

export default function SettingsForm() {
  const api = useData();
  const mode = useDataMode();
  const isLocal = mode === "local";
  const [rules, setRules] = useState<PayrollRules>(defaultRules);
  const [holidaysText, setHolidaysText] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    void api
      .getRules()
      .then((r) => {
        setRules(r);
        setHolidaysText(r.holidays.join("\n"));
        setLoading(false);
      })
      .catch((e) => {
        setMessage({ type: "error", text: errorMessage(e, "加载规则失败") });
        setLoading(false);
      });
  }, [api]);

  function set<K extends keyof PayrollRules>(key: K, value: PayrollRules[K]) {
    setRules((prev) => ({ ...prev, [key]: value }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    setSaving(true);
    const holidays = holidaysText
      .split(/[\n,，]/)
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      const saved = await api.saveRules({ ...rules, holidays });
      setRules(saved);
      setHolidaysText(saved.holidays.join("\n"));
      setMessage({ type: "ok", text: isLocal ? "规则已保存到本机" : "规则已保存" });
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err, "保存规则失败") });
    } finally {
      setSaving(false);
    }
  }

  async function downloadBackup() {
    setMessage(null);
    try {
      const data = await api.exportBackup();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${isLocal ? "niuma-local-backup" : "niuma-backup"}-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err, "导出失败") });
    }
  }

  async function onImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setMessage(null);
    try {
      const text = await file.text();
      let payload: unknown;
      try {
        payload = JSON.parse(text);
      } catch {
        throw new Error("文件不是合法的 JSON");
      }
      const result = await api.importBackup(payload);
      const r = await api.getRules();
      setRules(r);
      setHolidaysText(r.holidays.join("\n"));
      setMessage({
        type: "ok",
        text: `${
          isLocal ? "备份已导入本机" : "备份已导入当前账号"
        }：新增或更新 ${result.imported} 条记录${result.skipped > 0 ? `，跳过 ${result.skipped} 条较旧记录` : ""}`,
      });
    } catch (err) {
      setMessage({ type: "error", text: errorMessage(err, "导入失败：文件格式不正确") });
    } finally {
      e.target.value = "";
    }
  }

  if (loading) {
    return <div className="card p-8 text-center text-sm text-slate-400">加载中…</div>;
  }

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-5">
      <Section title="薪资标准" icon={Banknote} tone={tone.brand}>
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

      <Section title="作息与考勤" icon={Clock} tone={tone.sky}>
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

      <Section title="加班倍率" icon={TrendingUp} tone={tone.violet}>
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

      <Section title="扣款与奖金" icon={Receipt} tone={tone.rose}>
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

      <Section title="其他" icon={SlidersHorizontal} tone={tone.slate}>
        <label className="text-sm">
          <span className="field-label">货币符号</span>
          <input
            value={rules.currency}
            onChange={(e) => set("currency", e.target.value)}
            className="input"
          />
        </label>
        <label className="text-sm sm:col-span-2">
          <span className="field-label">法定节假日（每行一个，YYYY-MM-DD）</span>
          <textarea
            value={holidaysText}
            onChange={(e) => setHolidaysText(e.target.value)}
            rows={4}
            placeholder={"2026-01-01\n2026-05-01"}
            className="input resize-y"
          />
        </label>
      </Section>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <button type="submit" disabled={saving} className="btn-primary">
          <Save className="h-4 w-4" />
          {saving ? "保存中…" : "保存规则"}
        </button>
        <button type="button" onClick={() => void downloadBackup()} className="btn-secondary">
          <Download className="h-4 w-4" />
          导出备份（JSON）
        </button>
        <button type="button" onClick={() => fileRef.current?.click()} className="btn-secondary">
          <Upload className="h-4 w-4" />
          {isLocal ? "导入备份 / 旧版数据到本机" : "导入备份 / 旧版数据"}
        </button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => void onImportFile(e)} />
        {message && (
          <span className={`text-sm ${message.type === "ok" ? "text-emerald-600" : "text-red-600"}`}>
            {message.text}
          </span>
        )}
      </div>
      <p className="text-xs text-slate-400">
        {isLocal
          ? "当前为本地模式：规则与记录只保存在本机浏览器，请定期导出备份。登录后会把本机数据合并到云端账号。"
          : "当前已登录：数据保存在云端账号。导入支持旧版「牛马打卡」导出的 JSON 备份（{\"rules\", \"records\"}），记录会按当前规则重新计算并合并到当前账号。"}
      </p>
    </form>
  );
}

function Section({
  title,
  icon: Icon,
  tone,
  children,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  tone: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card p-4 sm:p-5">
      <h2 className="mb-4 flex items-center gap-2.5 font-semibold tracking-tight">
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${tone}`}>
          <Icon className="h-4 w-4" />
        </span>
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
      <span className="field-label">{label}</span>
      <input
        type="number"
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="input"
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
      <span className="field-label">{label}</span>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input"
      />
    </label>
  );
}
