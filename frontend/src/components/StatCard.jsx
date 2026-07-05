const colorMap = {
  indigo: {
    icon: "bg-indigo-50 text-indigo-600",
    dot: "bg-indigo-500",
  },
  violet: {
    icon: "bg-violet-50 text-violet-600",
    dot: "bg-violet-500",
  },
  emerald: {
    icon: "bg-emerald-50 text-emerald-600",
    dot: "bg-emerald-500",
  },
};

export default function StatCard({ title, value, icon: Icon, color = "indigo", trend }) {
  const colors = colorMap[color] || colorMap.indigo;

  return (
    <div className="stat-card animate-fade-in-up">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
          {trend && (
            <p className="mt-1 text-xs font-medium text-emerald-600">{trend}</p>
          )}
        </div>

        {Icon && (
          <div
            className={`flex h-11 w-11 items-center justify-center rounded-xl ${colors.icon}`}
          >
            <Icon size={22} strokeWidth={2} />
          </div>
        )}
      </div>

      <div className={`mt-4 h-1 w-8 rounded-full ${colors.dot} opacity-60`} />
    </div>
  );
}
