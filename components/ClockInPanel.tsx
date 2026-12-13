"use client";

import { useEffect, useState } from "react";
import { LogIn, LogOut, CheckCircle2, Clock3 } from "lucide-react";
import type { AttendanceRecord, PayrollRules } from "@/lib/types";
import { getRecord, getRules, saveRecordFromInput } from "@/lib/store";
import { nowHHmm, todayKey } from "@/lib/dates";
import { statusMeta } from "@/lib/meta";

interface Props {
  onChanged?: () => void;
}

export default function ClockInPanel({ onChanged }: Props) {
  const [rules, setRules] = useState<PayrollRules>(() => getRules());
  const [current, setCurrent] = useState<AttendanceRecord | null>(null);
  const [time, setTime] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setRules(getRules());
    setCurrent(getRecord(todayKey()));
    setTime(nowHHmm());
    const timer = setInterval(() => setTime(nowHHmm()), 15_000);
    return () => clearInterval(timer);
  }, []);

  function punch(field: "checkIn" | "checkOut") {
    setSaving(true);
    setError(null);
    try {
      const record = saveRecordFromInput({
        date: todayKey(),
        checkIn: current?.checkIn ?? null,
        checkOut: current?.checkOut ?? null,
        note: current?.note ?? "",
        [field]: nowHHmm(),
      });
      setCurrent(record);
      onChanged?.();
    } catch (e) {
      setError(e instanceof Error ? e.message : "打卡失败");
    } finally {
      setSaving(false);
    }
  }

  const meta = current ? statusMeta[current.status] : null;

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-col items-center gap-4">
        <div className="flex items-center gap-1.5 text-sm text-slate-500">
          <Clock3 className="h-4 w-4" />
          {todayKey()} · 作息 {rules.workStartTime} - {rules.workEndTime}
        </div>

        <div className="text-4xl font-bold tabular-nums tracking-tight sm:text-5xl">
          {time}
        </div>

        {meta && current && (
          <span className={`rounded-full px-3 py-1 text-sm ${meta.className}`}>
            {meta.label}
          </span>
        )}

        <div className="grid w-full max-w-md grid-cols-2 gap-3 sm:gap-4">
          <div className="rounded-xl bg-slate-50 p-3 text-center sm:p-4">
            <div className="text-xs text-slate-500">上班打卡</div>
            <div className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">
              {current?.checkIn ?? "--:--"}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 text-center sm:p-4">
            <div className="text-xs text-slate-500">下班打卡</div>
            <div className="mt-1 text-xl font-semibold tabular-nums sm:text-2xl">
              {current?.checkOut ?? "--:--"}
            </div>
          </div>
        </div>

        <div className="w-full max-w-md">
          {!current?.checkIn && (
            <button
              onClick={() => punch("checkIn")}
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-base font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
            >
              <LogIn className="h-5 w-5" />
              {saving ? "提交中…" : "上班打卡"}
            </button>
          )}
          {current?.checkIn && !current?.checkOut && (
            <button
              onClick={() => punch("checkOut")}
              disabled={saving}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-base font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              <LogOut className="h-5 w-5" />
              {saving ? "提交中…" : "下班打卡"}
            </button>
          )}
          {current?.checkOut && (
            <div className="flex items-center justify-center gap-1.5 py-2 text-sm text-slate-500">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              今日已完成打卡
            </div>
          )}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </section>
  );
}
