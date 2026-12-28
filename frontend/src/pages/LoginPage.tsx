import { useState } from "react";
import { CalendarCheck2, LogIn, UserPlus } from "lucide-react";
import { authClient } from "@/auth/client";

type Mode = "signin" | "signup";

export default function LoginPage() {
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
              登录后，考勤与薪资数据安全保存在云端，换设备也能继续使用。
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
      </div>
    </div>
  );
}
