"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { AttendanceRecord } from "@/lib/types";
import { statusMeta } from "@/lib/meta";
import { todayKey } from "@/lib/dates";

interface Props {
  initialRecords: AttendanceRecord[];
  initialMonth: string;
  months: string[];
}

export default function AttendanceManager({ initialRecords, initialMonth, months }: Props) {
  const router = useRouter();
  const [month, setMonth] = useState(initialMonth);
  const [records, setRecords] = useState<AttendanceRecord[]>(initialRecords);
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);

  async function changeMonth(m: string) {
    setMonth(m);
    setLoading(true);
    const res = await fetch(`/api/attendance?month=${m}`);
    const data = await res.json();
    setRecords(data.records);
    setLoading(false);
  }

  async function saveRecord(updated: AttendanceRecord) {
    const res = await fetch(`/api/attendance/${updated.date}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        checkIn: updated.checkIn || null,
        checkOut: updated.checkOut || null,
        note: updated.note,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setRecords((prev) => prev.map((x) => (x.date === updated.date ? data.record : x)));
      router.refresh();
    }
  }

  async function removeRecord(date: string) {
    if (!confirm(`确认删除 ${date} 的打卡记录？`)) return;
    await fetch(`/api/attendance/${date}`, { method: "DELETE" });
    setRecords((prev) => prev.filter((x) => x.date !== date));
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={month}
          onChange={(e) => changeMonth(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          {months.map((m) => (
            <option key={m} value={m}>{m}</option>
          ))}
        </select>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          {showAdd ? "收起补录" : "＋ 补录记录"}
        </button>
      </div>

      {showAdd && (
        <AddForm
          onAdded={(record) => {
            setRecords((prev) => {
              const next = prev.filter((x) => x.date !== record.date);
              next.push(record);
              return next.sort((a, b) => a.date.localeCompare(b.date));
            });
            setShowAdd(false);
            router.refresh();
          }}
        />
      )}

      {loading ? (
        <div className="rounded-2xl bg-white p-10 text-center text-slate-500 shadow-sm">加载中…</div>
      ) : records.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center text-slate-500 shadow-sm">
          本月暂无打卡记录
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-slate-500">
                <th className="px-4 py-3">日期</th>
                <th className="px-4 py-3">上班</th>
                <th className="px-4 py-3">下班</th>
                <th className="px-4 py-3">状态</th>
                <th className="px-4 py-3">备注</th>
                <th className="px-4 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <EditableRow
                  key={r.date}
                  record={r}
                  onSave={saveRecord}
                  onDelete={removeRecord}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function EditableRow({
  record,
  onSave,
  onDelete,
}: {
  record: AttendanceRecord;
  onSave: (r: AttendanceRecord) => void;
  onDelete: (date: string) => void;
}) {
  const [checkIn, setCheckIn] = useState(record.checkIn ?? "");
  const [checkOut, setCheckOut] = useState(record.checkOut ?? "");
  const [note, setNote] = useState(record.note);
  const [saving, setSaving] = useState(false);

  const meta = statusMeta[record.status];
  const dirty =
    checkIn !== (record.checkIn ?? "") ||
    checkOut !== (record.checkOut ?? "") ||
    note !== record.note;

  async function handleSave() {
    setSaving(true);
    await onSave({ ...record, checkIn: checkIn || null, checkOut: checkOut || null, note });
    setSaving(false);
  }

  return (
    <tr className="border-b last:border-0">
      <td className="px-4 py-3 tabular-nums">{record.date}</td>
      <td className="px-4 py-3">
        <input
          type="time"
          value={checkIn}
          onChange={(e) => setCheckIn(e.target.value)}
          className="rounded-md border border-slate-200 px-2 py-1 tabular-nums"
        />
      </td>
      <td className="px-4 py-3">
        <input
          type="time"
          value={checkOut}
          onChange={(e) => setCheckOut(e.target.value)}
          className="rounded-md border border-slate-200 px-2 py-1 tabular-nums"
        />
      </td>
      <td className="px-4 py-3">
        <span className={`rounded-full px-2.5 py-0.5 text-xs ${meta.className}`}>{meta.label}</span>
      </td>
      <td className="px-4 py-3">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="备注"
          className="w-32 rounded-md border border-slate-200 px-2 py-1 text-sm"
        />
      </td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-2">
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="rounded-md bg-brand-50 px-3 py-1 text-xs text-brand-700 hover:bg-brand-100 disabled:opacity-40"
          >
            保存
          </button>
          <button
            onClick={() => onDelete(record.date)}
            className="rounded-md bg-red-50 px-3 py-1 text-xs text-red-600 hover:bg-red-100"
          >
            删除
          </button>
        </div>
      </td>
    </tr>
  );
}

function AddForm({ onAdded }: { onAdded: (r: AttendanceRecord) => void }) {
  const [date, setDate] = useState(todayKey());
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date, checkIn: checkIn || null, checkOut: checkOut || null, note }),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(data.error ?? "保存失败");
      return;
    }
    onAdded(data.record);
  }

  return (
    <form
      onSubmit={submit}
      className="grid grid-cols-2 gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-5"
    >
      <label className="text-sm">
        <span className="mb-1 block text-slate-500">日期</span>
        <input
          type="date"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="w-full rounded-md border border-slate-200 px-2 py-1.5"
        />
      </label>
      <label className="text-sm">
        <span className="mb-1 block text-slate-500">上班</span>
        <input
          type="time"
          value={checkIn}
          onChange={(e) => setCheckIn(e.target.value)}
          className="w-full rounded-md border border-slate-200 px-2 py-1.5"
        />
      </label>
      <label className="text-sm">
        <span className="mb-1 block text-slate-500">下班</span>
        <input
          type="time"
          value={checkOut}
          onChange={(e) => setCheckOut(e.target.value)}
          className="w-full rounded-md border border-slate-200 px-2 py-1.5"
        />
      </label>
      <label className="text-sm">
        <span className="mb-1 block text-slate-500">备注</span>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-md border border-slate-200 px-2 py-1.5"
        />
      </label>
      <div className="flex items-end">
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {saving ? "保存中" : "保存记录"}
        </button>
      </div>
      {error && <p className="col-span-full text-sm text-red-600">{error}</p>}
    </form>
  );
}
