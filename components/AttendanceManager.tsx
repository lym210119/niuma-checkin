"use client";

import { useEffect, useState } from "react";
import { Plus, Save, Trash2, Inbox, CalendarDays } from "lucide-react";
import type { AttendanceRecord } from "@/lib/types";
import {
  deleteRecord,
  getAllRecords,
  saveRecordFromInput,
} from "@/lib/store";
import { safeStatusMeta } from "@/lib/meta";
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
            className="input w-full pl-9 sm:w-auto"
          >
            {months.map((m) => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
        <button
          onClick={() => setShowAdd((v) => !v)}
          className="btn-primary sm:w-auto"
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
        <div className="card flex flex-col items-center gap-3 p-10 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Inbox className="h-6 w-6" />
          </span>
          <div>
            <p className="font-medium text-slate-700">本月暂无打卡记录</p>
            <p className="mt-0.5 text-sm text-slate-400">可点击「补录记录」手动添加</p>
          </div>
        </div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[620px] text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
                <th className="th">日期</th>
                <th className="th">上班</th>
                <th className="th">下班</th>
                <th className="th">状态</th>
                <th className="th">备注</th>
                <th className="th text-right">操作</th>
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

  const meta = safeStatusMeta(record.status);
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
    <tr className="border-b border-slate-100 last:border-0">
      <td className="td tabular-nums">{record.date}</td>
      <td className="td">
        <input
          type="time"
          value={checkIn}
          onChange={(e) => setCheckIn(e.target.value)}
          className="input py-1.5 tabular-nums"
        />
      </td>
      <td className="td">
        <input
          type="time"
          value={checkOut}
          onChange={(e) => setCheckOut(e.target.value)}
          className="input py-1.5 tabular-nums"
        />
      </td>
      <td className="td">
        <span className={`chip ${meta.className}`}>{meta.label}</span>
      </td>
      <td className="td">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="备注"
          className="input min-w-[7rem] py-1.5 text-sm"
        />
      </td>
      <td className="td">
        <div className="flex justify-end gap-2">
          <button
            onClick={handleSave}
            disabled={!dirty || saving}
            className="btn-soft"
          >
            <Save className="h-3.5 w-3.5" />
            保存
          </button>
          <button onClick={() => onDelete(record.date)} className="btn-danger">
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
    <form onSubmit={submit} className="card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
      <label className="text-sm">
        <span className="field-label">日期</span>
        <input
          type="date"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="input"
        />
      </label>
      <label className="text-sm">
        <span className="field-label">上班</span>
        <input
          type="time"
          value={checkIn}
          onChange={(e) => setCheckIn(e.target.value)}
          className="input"
        />
      </label>
      <label className="text-sm">
        <span className="field-label">下班</span>
        <input
          type="time"
          value={checkOut}
          onChange={(e) => setCheckOut(e.target.value)}
          className="input"
        />
      </label>
      <label className="text-sm">
        <span className="field-label">备注</span>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="input"
        />
      </label>
      <div className="flex items-end">
        <button type="submit" disabled={saving} className="btn-primary w-full">
          <Save className="h-4 w-4" />
          {saving ? "保存中" : "保存记录"}
        </button>
      </div>
      {error && <p className="col-span-full text-sm text-red-600">{error}</p>}
    </form>
  );
}
