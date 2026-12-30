import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarCheck2, LogIn, UserPlus } from "lucide-react";
import { authClient } from "@/auth/client";
import { createHttpProvider, errorMessage } from "@/data/http";
import { clearLocalSyncData, readLocalSyncPayload } from "@shared/local-sync";
import type { SyncNotice } from "@/components/SyncNotice";

type Mode = "signin" | "signup";

export default function LoginPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === "signup" && !name.trim()) {
      setError("请填写昵称");
      return;
    }
    if (password.length < 8) {
      setError("密码至少 8 位");
      return;
    }
    setLoading(true);
    try {
      if (mode === "signin") {
        const { error: authError } = await authClient.signIn.email({ email, password });
        if (authError) throw new Error(authError.message || "登录失败");
      } else {
        const { error: authError } = await authClient.signUp.email({
          email,
          password,
          name: name.trim(),
        });
        if (authError) throw new Error(authError.message || "注册失败");
      }
      // 登录 / 注册成功后，把本机数据合并到云端账号；失败不影响登录，给出提示
      let notice: SyncNotice | undefined;
      try {
        const payload = readLocalSyncPayload(window.localStorage);
        if (payload) {
          const result = await createHttpProvider().importBackup(payload);
          // 合并成功后清空本机数据，避免下次登录重复合并或旧规则覆盖云端
          clearLocalSyncData(window.localStorage);
          const rulesNote = result.rulesImported
            ? "，并导入本机规则"
            : payload.rules
              ? "，云端规则较新，保留云端规则"
              : "";
          notice = {
            type: "ok",
            text: `本机数据已合并到云端账号：新增或更新 ${result.imported} 条记录${
              result.skipped > 0 ? `，跳过 ${result.skipped} 条较旧记录` : ""
            }${rulesNote}。本机已不再保留已合并的数据。`,
          };
        }
      } catch (err) {
        notice = {
          type: "error",
          text: `登录成功，但本机数据合并到云端失败：${errorMessage(
            err,
            "网络异常",
          )}。本机数据仍保留，可先在「设置」页导出备份，登录后再导入。`,
        };
      }
      navigate("/", { replace: true, state: notice ? { syncNotice: notice } : undefined });
    } catch (err) {
      setError(err instanceof Error ? err.message : "操作失败，请重试");
    } finally {
      setLoading(false);
    }
  }

  const isSignUp = mode === "signup";

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-indigo-600 text-white shadow-lift">
            <CalendarCheck2 className="h-6 w-6" />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight">牛马打卡</h1>
            <p className="mt-1 text-sm text-slate-500">
              打工人的工资核对本：记考勤，月底核对工资。登录后数据保存在云端，换设备也能继续使用。
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="card space-y-4 p-5 sm:p-6">
          <div className="flex rounded-xl bg-slate-100 p-1 text-sm">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 font-medium transition ${
                !isSignUp ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              登录
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2 font-medium transition ${
                isSignUp ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              注册
            </button>
          </div>

          {isSignUp && (
            <label className="block text-sm">
              <span className="field-label">昵称</span>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="你的名字"
                autoComplete="nickname"
                className="input"
              />
            </label>
          )}

          <label className="block text-sm">
            <span className="field-label">邮箱</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="input"
            />
          </label>

          <label className="block text-sm">
            <span className="field-label">密码</span>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="至少 8 位"
              autoComplete={isSignUp ? "new-password" : "current-password"}
              className="input"
            />
          </label>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {isSignUp ? <UserPlus className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
            {loading ? "提交中…" : isSignUp ? "注册并登录" : "登录"}
          </button>

          <p className="text-center text-xs text-slate-400">
            已有旧版浏览器备份？登录后在「设置」页导入 JSON 即可恢复数据。
          </p>
        </form>

        <div className="mt-4 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 transition hover:text-brand-700"
          >
            先不登录，直接使用
          </Link>
          <p className="mt-1 text-xs text-slate-400">数据只保存在本机浏览器，登录后可合并到云端账号</p>
          <Link
            to="/landing"
            className="mt-3 inline-block text-xs font-medium text-slate-500 underline-offset-2 transition hover:text-brand-600 hover:underline"
          >
            了解牛马打卡 · 预约早鸟价
          </Link>
        </div>
      </div>
    </div>
  );
}
