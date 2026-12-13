"use client";

import { useEffect, useState } from "react";
import { Plus, Save, Trash2, Inbox, CalendarDays } from "lucide-react";
import type { AttendanceRecord } from "@/lib/types";
import {
  deleteRecord,
  getAllRecords,
  saveRecordFromInput,
} from "@/lib/store";
import { statusMeta } from "@/lib/meta";
import { todayKey } from "@/lib/dates";

interface Props {
  initialMonth: string;
  months: string[];
}

function recordsOfMonth(month: string): AttendanceRecord[] {
  return Object.values(getAllRecords())
    .filter((r) => r.date.startsWith(month))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export default function AttendanceManager({ initialMonth, months }: Props) {
  const [month, setMonth] = useState(initialMonth);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [showAdd, setShowAdd] = useState(false);

  useEffect(() => {
    setRecords(recordsOfMonth(month));
  }, [month]);

  function refresh() {
    setRecords(recordsOfMonth(month));
  }

  function saveRecord(updated: AttendanceRecord) {
    const record = saveRecordFromInput({
      date: updated.date,
      checkIn: updated.checkIn,
      checkOut: updated.checkOut,
      note: updated.note,
    });
    setRecords((prev) => prev.map((x) => (x.date === updated.date ? record : x)));
  }

  function removeRecord(date: string) {
    if (!confirm(`确认删除 ${date} 的打卡记录？`)) return;
    deleteRecord(date);
    refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative">
          <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <select
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm sm:w-auto"
          >
            {months.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          {showAdd ? "收起补录" : "补录记录"}
        </button>
      </div>

      {showAdd && (
        <AddForm
          onAdded={() => {
            refresh();
            setShowAdd(false);
          }}
        />
      )}

      {records.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-white p-10 text-center text-slate-500 shadow-sm">
          <Inbox className="h-8 w-8 text-slate-300" />
          <span>本月暂无打卡记录</span>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[620px] text-sm">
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

  function handleSave() {
    setSaving(true);
    onSave({ ...record, checkIn: checkIn || null, checkOut: checkOut || null, note });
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
          className="w-full rounded-md border border-slate-200 px-2 py-1.5 tabular-nums"
        />
      </td>
      <td className="px-4 py-3">
        <input
          type="time"
          value={checkOut}
          onChange={(e) => setCheckOut(e.target.value)}
          className="w-full rounded-md border border-slate-200 px-2 py-1.5 tabular-nums"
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
          className="w-full min-w-[7rem] rounded-md border border-slate-200 px-2 py-1.5 text-sm"
        />
      </td>
      <td className="px-4 py-3">
        <div className="flex justify-end gap-2">
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="flex items-center gap-1 rounded-md bg-brand-50 px-3 py-1.5 text-xs text-brand-700 hover:bg-brand-100 disabled:opacity-40"
          >
            <Save className="h-3.5 w-3.5" />
            保存
          </button>
          <button
            onClick={() => onDelete(record.date)}
            className="flex items-center gap-1 rounded-md bg-red-50 px-3 py-1.5 text-xs text-red-600 hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5" />
            删除
          </button>
        </div>
      </td>
    </tr>
  );
}

function AddForm({ onAdded }: { onAdded: () => void }) {
  const [date, setDate] = useState(todayKey());
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      saveRecordFromInput({ date, checkIn: checkIn || null, checkOut: checkOut || null, note });
      onAdded();
    } catch {
      setError("保存失败");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="grid grid-cols-1 gap-3 rounded-2xl bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5"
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
          className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          {saving ? "保存中" : "保存记录"}
        </button>
      </div>
      {error && <p className="col-span-full text-sm text-red-600">{error}</p>}
    </form>
  );
}
