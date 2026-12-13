"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import type { AttendanceRecord, PayrollRules } from "@/lib/types";
import { nowHHmm, todayKey } from "@/lib/dates";
import { statusMeta } from "@/lib/meta";

interface Props {
  record: AttendanceRecord | null;
  rules: PayrollRules;
}

export default function ClockInPanel({ record, rules }: Props) {
  const router = useRouter();
  const [current, setCurrent] = useState<AttendanceRecord | null>(record);
  const [time, setTime] = useState(nowHHmm());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setTime(nowHHmm()), 15_000);
    return () => clearInterval(timer);
  }, []);

  async function punch(field: "checkIn" | "checkOut") {
    setSaving(true);
    setError(null);
    const payload = {
      date: todayKey(),
      checkIn: current?.checkIn ?? null,
      checkOut: current?.checkOut ?? null,
      note: current?.note ?? "",
      [field]: nowHHmm(),
    };
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "打卡失败");
      setCurrent(data.record);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "打卡失败");
    } finally {
      setSaving(false);
    }
  }

  const meta = current ? statusMeta[current.status] : null;

  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <div className="flex flex-col items-center gap-4">
        <div className="text-sm text-slate-500">
          {todayKey()} · 作息 {rules.workStartTime} - {rules.workEndTime}
        </div>
        <div className="text-5xl font-bold tabular-nums tracking-tight">{time}</div>
        {meta && current && (
          <span className={`rounded-full px-3 py-1 text-sm ${meta.className}`}>
            {meta.label}
          </span>
        )}

        <div className="mt-2 grid w-full max-w-md grid-cols-2 gap-4 text-center">
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="text-xs text-slate-500">上班打卡</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums">
              {current?.checkIn ?? "--:--"}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <div className="text-xs text-slate-500">下班打卡</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums">
              {current?.checkOut ?? "--:--"}
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          {!current?.checkIn && (
            <button
              onClick={() => punch("checkIn")}
              disabled={saving}
              className="rounded-xl bg-brand-600 px-6 py-2.5 font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
            >
              {saving ? "提交中…" : "上班打卡"}
            </button>
          )}
          {current?.checkIn && !current?.checkOut && (
            <button
              onClick={() => punch("checkOut")}
              disabled={saving}
              className="rounded-xl bg-emerald-600 px-6 py-2.5 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {saving ? "提交中…" : "下班打卡"}
            </button>
          )}
          {current?.checkOut && (
            <div className="self-center text-sm text-slate-500">今日已完成打卡 ✅</div>
          )}
        </div>

        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    </section>
  );
}
