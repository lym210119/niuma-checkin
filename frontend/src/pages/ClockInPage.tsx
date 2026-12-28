import { useCallback, useEffect, useState } from "react";
import { History } from "lucide-react";
import ClockInPanel from "@/components/ClockInPanel";
import RecordTable from "@/components/RecordTable";
import { errorMessage } from "@/api/client";
import { useData } from "@/data/context";
import type { AttendanceRecord } from "@shared/types";

export default function ClockInPage() {
  const api = useData();
  const [recent, setRecent] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const all = await api.listRecords();
      setRecent([...all].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7));
      setError(null);
    } catch (e) {
      setError(errorMessage(e, "加载打卡记录失败"));
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <ClockInPanel onChanged={() => void load()} />
      <section className="space-y-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
            <History className="h-4 w-4" />
          </span>
          <h2 className="text-lg font-semibold tracking-tight">最近打卡</h2>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {loading ? (
          <div className="card p-8 text-center text-sm text-slate-400">加载中…</div>
        ) : (
          <RecordTable records={recent} />
        )}
      </section>
    </div>
  );
}
