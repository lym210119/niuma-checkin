import { useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck2,
  Check,
  Clock,
  Download,
  ListChecks,
  Minus,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { isValidContact, normalizeContact } from "@shared/reservation";
import { API_BASE, errorMessage } from "@/data/http";

const pains = [
  {
    title: "班次乱",
    text: "白班、夜班、临时顶班，月底记不清自己上了多少小时。",
  },
  {
    title: "加班没数",
    text: "说好有加班费，结账时却对不上。",
  },
  {
    title: "工资条看不懂",
    text: "补贴、扣款、罚款混在一起，不知道钱少在哪里。",
  },
  {
    title: "记录留不住",
    text: "记在纸上容易丢，换手机就没了，找公司评理时没凭证。",
  },
];

const benefits = [
  {
    icon: Clock,
    text: "每天花 10 秒打卡，不用登记账号，数据只存在你自己的手机上。",
  },
  {
    icon: ListChecks,
    text: "补录漏掉的考勤，按自己的工资规则自动加总。",
  },
  {
    icon: Wallet,
    text: "每月底自动算出工资构成：基本工资、加班费、扣款（补贴项计划中）。",
  },
  {
    icon: Download,
    text: "随时导出 JSON 备份，换手机也不丢。",
  },
];

type CellValue = true | false | "计划中" | "登录后";

const planRows: { label: string; free: CellValue; pro: CellValue }[] = [
  { label: "记录 1 份工作、1 套工资规则", free: true, pro: true },
  { label: "本地保存，不用注册", free: true, pro: true },
  { label: "每日打卡、补录、当月工资核算（月薪规则）", free: true, pro: true },
  { label: "时薪 / 日薪与补贴", free: "计划中", pro: "计划中" },
  { label: "导出 JSON 备份", free: true, pro: true },
  { label: "多份工作、多套规则", free: false, pro: "计划中" },
  { label: "云端同步，换设备不丢", free: "登录后", pro: "登录后" },
  { label: "导出工资条图片", free: false, pro: "计划中" },
  { label: "历史月份与年度对比", free: false, pro: "计划中" },
];

const prices = [
  { name: "月付", price: "6 元", unit: "/ 月" },
  { name: "年付", price: "49 元", unit: "/ 年" },
  { name: "早鸟买断", price: "68 元", unit: "一次付费，长期使用", highlight: true },
];

const faqs = [
  {
    q: "要注册吗？",
    a: "不用。不注册也能用。数据保存在你的手机里，登录后即可免费同步到云端。",
  },
  {
    q: "记录会丢吗？",
    a: "数据保存在本机，可以随时导出 JSON 备份。登录后自动使用云同步，云同步免费。",
  },
  {
    q: "现在能买吗？",
    a: "还在打磨阶段，先开放预约。上线后会按预约顺序通知。",
  },
];

function PlanCell({ value }: { value: CellValue }) {
  if (value === true) {
    return <Check className="mx-auto h-4 w-4 text-brand-600" aria-label="有" />;
  }
  if (value === false) {
    return <Minus className="mx-auto h-4 w-4 text-slate-300" aria-label="无" />;
  }
  return <span className="text-xs text-slate-500">{value}</span>;
}

export default function LandingPage() {
  const [contact, setContact] = useState("");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const normalized = normalizeContact(contact);
    if (!normalized) {
      setError("请填写邮箱或手机号，上线时才能通知你");
      return;
    }
    if (!isValidContact(normalized)) {
      setError("请填写有效的邮箱或手机号");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/api/reservations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact: normalized, name }),
      });
      if (!res.ok) {
        let message = "提交失败，请稍后重试";
        try {
          const data = (await res.json()) as { error?: unknown };
          if (typeof data.error === "string" && data.error) message = data.error;
        } catch {
          // 非 JSON 响应，使用默认提示
        }
        throw new Error(message);
      }
      setDone(true);
    } catch (err) {
      setError(errorMessage(err, "提交失败，请稍后重试"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <Link to="/landing" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-indigo-600 text-white shadow-lift">
            <CalendarCheck2 className="h-5 w-5" />
          </span>
          <span className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            牛马打卡
          </span>
        </Link>
        <Link to="/" className="text-sm font-medium text-brand-600 transition hover:text-brand-700">
          进入工资核对本
        </Link>
      </header>

      <main className="mx-auto w-full max-w-5xl space-y-14 px-4 pb-20 sm:px-6">
        {/* 首屏 */}
        <section className="pt-6 text-center sm:pt-12">
          <h1 className="mx-auto max-w-3xl text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">
            牛马打卡 —— 打工人的工资核对本
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
            每天花 10 秒记考勤，月底算清工资有没有少发。
          </p>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-slate-500">
            不注册也能用，数据只保存在你手机里。加班、夜班、扣款，一笔一笔对清楚。
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a href="#reserve" className="btn-primary w-full sm:w-auto">
              预约早鸟价
            </a>
            <Link to="/" className="btn-secondary w-full sm:w-auto">
              先试用（免注册）
            </Link>
          </div>
        </section>

        {/* 痛点 */}
        <section>
          <h2 className="text-center text-xl font-semibold tracking-tight sm:text-2xl">
            这些情况，你熟悉吗？
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {pains.map((p) => (
              <div key={p.title} className="card p-4 sm:p-5">
                <div className="text-base font-semibold">{p.title}</div>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{p.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* 你能得到什么 */}
        <section>
          <h2 className="text-center text-xl font-semibold tracking-tight sm:text-2xl">
            你能得到什么
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {benefits.map((b) => {
              const Icon = b.icon;
              return (
                <div key={b.text} className="card flex items-start gap-3 p-4 sm:p-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <p className="text-sm leading-relaxed text-slate-600">{b.text}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 免费版与 Pro 版 */}
        <section>
          <h2 className="text-center text-xl font-semibold tracking-tight sm:text-2xl">
            免费版与 Pro 版
          </h2>
          <div className="card mt-6 overflow-x-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-slate-500">
                  <th className="th">权益</th>
                  <th className="th text-center">免费版</th>
                  <th className="th text-center">Pro</th>
                </tr>
              </thead>
              <tbody>
                {planRows.map((row) => (
                  <tr key={row.label} className="border-b border-slate-100 last:border-0">
                    <td className="td">{row.label}</td>
                    <td className="td text-center">
                      <PlanCell value={row.free} />
                    </td>
                    <td className="td text-center">
                      <PlanCell value={row.pro} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-center text-xs text-slate-500">
            登录后云同步免费。Pro 功能仍在开发，预约后会在上线时收到通知。
          </p>
        </section>

        {/* 价格与早鸟 */}
        <section>
          <h2 className="text-center text-xl font-semibold tracking-tight sm:text-2xl">
            价格与早鸟
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {prices.map((p) => (
              <div
                key={p.name}
                className={`card p-5 ${
                  p.highlight ? "border-brand-300 bg-white ring-2 ring-brand-100" : ""
                }`}
              >
                <div className="text-sm font-medium text-slate-500">{p.name}</div>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-3xl font-bold tabular-nums">{p.price}</span>
                  <span className="text-xs text-slate-500">{p.unit}</span>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 text-center text-xs text-slate-500">
            早鸟价是上线前的预约价。上线后会在通知中告知正式价格。
          </p>
        </section>

        {/* 预约 */}
        <section id="reserve" className="scroll-mt-6">
          <div className="card mx-auto max-w-xl p-5 sm:p-7">
            <h2 className="text-xl font-semibold tracking-tight">预约早鸟价</h2>
            <p className="mt-2 text-sm text-slate-600">
              留下联系方式，上线时我们第一时间通知你，预约不收费。
            </p>

            {done ? (
              <div className="mt-5 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-700">
                <div className="flex items-center gap-2 font-semibold">
                  <ShieldCheck className="h-4 w-4" />
                  预约成功
                </div>
                <p className="mt-1">
                  预约不收费。上线时我们会按你留下的联系方式通知你，不会用于其他用途。
                </p>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-4 space-y-3">
                <label className="block text-sm">
                  <span className="field-label">称呼（选填）</span>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={50}
                    placeholder="怎么称呼你"
                    autoComplete="nickname"
                    className="input"
                  />
                </label>
                <label className="block text-sm">
                  <span className="field-label">联系方式（必填）</span>
                  <input
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    required
                    maxLength={100}
                    placeholder="邮箱或手机号"
                    autoComplete="email"
                    inputMode="email"
                    className="input"
                  />
                </label>
                <p className="text-xs text-slate-500">
                  只用于上线通知，预约不收费，不会用于其他用途。
                </p>
                {error && <p className="text-sm text-red-600">{error}</p>}
                <button type="submit" disabled={submitting} className="btn-primary w-full">
                  {submitting ? "提交中…" : "预约早鸟价"}
                </button>
              </form>
            )}
          </div>
        </section>

        {/* 常见问题 */}
        <section>
          <h2 className="text-center text-xl font-semibold tracking-tight sm:text-2xl">
            常见问题
          </h2>
          <div className="mx-auto mt-6 max-w-2xl space-y-3">
            {faqs.map((f) => (
              <div key={f.q} className="card p-4 sm:p-5">
                <div className="text-sm font-semibold">{f.q}</div>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">{f.a}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
