import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LogIn,
  LogOut,
  CheckCircle2,
  Clock3,
  CalendarDays,
} from "lucide-react";
import type { AttendanceRecord, PayrollRules, AttendanceStatus } from "@shared/types";
import { defaultRules } from "@shared/defaults";
import { getDayType, nowHHmm, todayKey } from "@shared/dates";
import { fmtMoney } from "@shared/format";
import { safeStatusMeta } from "@shared/meta";
import { estimateDayPay } from "@shared/payroll";
import { errorMessage } from "@/data/http";
import { useData } from "@/data/context";

interface Props {
  onChanged?: () => void;
}

const dotByStatus: Record<AttendanceStatus, string> = {
  normal: "bg-emerald-400",
  late: "bg-amber-400",
  early_leave: "bg-orange-400",
  absent: "bg-red-400",
  rest: "bg-slate-400",
  holiday: "bg-violet-400",
};

export default function ClockInPanel({ onChanged }: Props) {
  const api = useData();
  const [rules, setRules] = useState<PayrollRules>(defaultRules);
  const [current, setCurrent] = useState<AttendanceRecord | null>(null);
  const [time, setTime] = useState(() => nowHHmm());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [nextRules, today] = await Promise.all([api.getRules(), api.getRecord(todayKey())]);
      setRules(nextRules);
      setCurrent(today);
      setError(null);
    } catch (e) {
      setError(errorMessage(e, "加载今日打卡失败"));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const timer = setInterval(() => setTime(nowHHmm()), 15_000);
    return () => clearInterval(timer);
  }, []);

  async function punch(field: "checkIn" | "checkOut") {
    setSaving(true);
    setError(null);
    try {
      const record = await api.saveRecord(todayKey(), {
        checkIn: current?.checkIn ?? null,
        checkOut: current?.checkOut ?? null,
        note: current?.note ?? "",
        [field]: nowHHmm(),
      });
      setCurrent(record);
      onChanged?.();
    } catch (e) {
      setError(errorMessage(e, "打卡失败"));
    } finally {
      setSaving(false);
    }
  }

  const meta = current ? safeStatusMeta(current.status) : null;
  const todayDayType = getDayType(todayKey(), rules.holidays);

  const todayEarned = useMemo(() => {
    if (!current?.checkIn) return null;
    return estimateDayPay(current, rules, time);
  }, [current, rules, time]);

  const todayEarnedText = loading
    ? "--"
    : fmtMoney(todayEarned ?? 0, rules.currency);

  const todayEarnedNote = loading
    ? "加载中…"
    : todayEarned !== null
      ? "按当前规则估算，不含全勤奖与固定扣除"
      : todayDayType === "workday"
        ? "今天还没上班打卡"
        : todayDayType === "weekend"
          ? "今天休息"
          : "今天节假日休息";

  return (
    <section className="relative overflow-hidden rounded-4xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 text-white shadow-glow">
      {/* 氛围光 */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-brand-500/30 blur-3xl" />
        <div className="absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.08),transparent_55%)]" />
      </div>

      <div className="relative flex flex-col items-center gap-5 p-5 sm:p-8">
        <div className="flex w-full flex-wrap items-center justify-center gap-2 sm:justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-white/80">
            <CalendarDays className="h-3.5 w-3.5" />
            {todayKey()}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-xs text-white/80">
            <Clock3 className="h-3.5 w-3.5" />
            作息 {rules.workStartTime} - {rules.workEndTime}
          </span>
        </div>

        <div className="text-center">
          <div className="text-[11px] font-medium uppercase tracking-[0.3em] text-white/50">
            现在时间
          </div>
          <div className="mt-1 text-5xl font-bold tabular-nums tracking-tight sm:text-6xl">
            {time}
          </div>
        </div>

        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-center backdrop-blur-sm">
          <div className="text-xs text-white/55">今天赚了多少</div>
          <div className="mt-0.5 text-3xl font-bold tabular-nums tracking-tight">
            {todayEarnedText}
          </div>
          <div className="mt-1 text-[11px] text-white/45">{todayEarnedNote}</div>
        </div>

        {meta && current && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-3 py-1 text-sm">
            <span className={`h-1.5 w-1.5 rounded-full ${dotByStatus[current.status] ?? "bg-slate-400"}`} />
            {meta.label}
          </span>
        )}

        <div className="grid w-full max-w-md grid-cols-2 gap-3 sm:gap-4">
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center backdrop-blur-sm">
            <div className="text-xs text-white/55">上班打卡</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums">
              {current?.checkIn ?? "--:--"}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center backdrop-blur-sm">
            <div className="text-xs text-white/55">下班打卡</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums">
              {current?.checkOut ?? "--:--"}
            </div>
          </div>
        </div>

        <div className="w-full max-w-md">
          {loading ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 py-3 text-center text-sm text-white/70">
              加载中…
            </div>
          ) : (
            <>
              {!current?.checkIn && (
                <button
                  onClick={() => void punch("checkIn")}
                  disabled={saving}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-base font-semibold text-slate-900 shadow-xl transition hover:bg-white/90 active:scale-[0.99] disabled:opacity-50"
                >
                  <LogIn className="h-5 w-5" />
                  {saving ? "提交中…" : "上班打卡"}
                </button>
              )}
              {current?.checkIn && !current?.checkOut && (
                <button
                  onClick={() => void punch("checkOut")}
                  disabled={saving}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 px-6 py-3.5 text-base font-semibold text-white shadow-xl shadow-emerald-500/25 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-50"
                >
                  <LogOut className="h-5 w-5" />
                  {saving ? "提交中…" : "下班打卡"}
                </button>
              )}
              {current?.checkOut && (
                <div className="flex items-center justify-center gap-1.5 rounded-2xl border border-emerald-400/20 bg-emerald-400/10 py-3 text-sm font-medium text-emerald-300">
                  <CheckCircle2 className="h-5 w-5" />
                  今日已完成打卡
                </div>
              )}
            </>
          )}
        </div>

        {error && <p className="text-sm text-red-300">{error}</p>}
      </div>
    </section>
  );
}
