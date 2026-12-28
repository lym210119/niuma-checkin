import { useLocation, useNavigate } from "react-router-dom";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { useDataMode } from "@/data/context";

export interface SyncNotice {
  type: "ok" | "error";
  text: string;
}

/** 登录后合并本机数据的提示条；显示一次后清除路由 state，刷新不再出现 */
export default function SyncNoticeBanner() {
  const location = useLocation();
  const navigate = useNavigate();
  const mode = useDataMode();
  // 只在登录状态显示：退出登录后立即消失，不残留上一次的合并结果
  if (mode !== "cloud") return null;
  const notice = (location.state as { syncNotice?: SyncNotice } | null)?.syncNotice;
  if (!notice) return null;

  const isOk = notice.type === "ok";

  function dismiss() {
    navigate(location.pathname, { replace: true, state: null });
  }

  return (
    <div
      role="status"
      className={`mb-4 flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
        isOk
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-amber-200 bg-amber-50 text-amber-800"
      }`}
    >
      {isOk ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      )}
      <p className="flex-1">{notice.text}</p>
      <button
        type="button"
        onClick={dismiss}
        className="rounded-md p-0.5 transition hover:bg-black/5"
        title="关闭提示"
        aria-label="关闭提示"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
