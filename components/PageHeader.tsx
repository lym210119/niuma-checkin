interface Props {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle?: string;
}

/** 内页统一页头：图标芯片 + 标题 + 副标题 */
export default function PageHeader({ icon: Icon, title, subtitle }: Props) {
  return (
    <div className="mb-5 flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200/70 bg-white text-brand-600 shadow-sm">
        <Icon className="h-5 w-5" />
      </span>
      <div>
        <h1 className="text-xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-400">{subtitle}</p>}
      </div>
    </div>
  );
}
