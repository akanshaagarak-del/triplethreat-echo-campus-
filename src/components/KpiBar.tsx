import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Users,
} from 'lucide-react';

interface KpiBarProps {
  totalIssues: number;
  activeIssues: number;
  resolvedIssues: number;
  criticalIssues: number;
  totalConfirmations: number;
}

export function KpiBar({
  totalIssues,
  activeIssues,
  resolvedIssues,
  criticalIssues,
  totalConfirmations,
}: KpiBarProps) {
  const resolutionRate =
    totalIssues > 0 ? Math.round((resolvedIssues / totalIssues) * 100) : 0;

  const stats = [
    {
      label: 'Total Issues',
      value: totalIssues,
      note: 'All logged records',
      icon: ClipboardList,
      circleClass: 'bg-blue-500 shadow-[0_0_20px_rgba(59,130,246,0.45)]',
      valueClass: 'text-white',
    },
    {
      label: 'Active Issues',
      value: activeIssues,
      note: 'Open or in progress',
      icon: Activity,
      circleClass: 'bg-violet-500 shadow-[0_0_20px_rgba(139,92,246,0.45)]',
      valueClass: 'text-violet-200',
    },
    {
      label: 'Resolved',
      value: resolvedIssues,
      note: `${resolutionRate}% completion`,
      icon: CheckCircle2,
      circleClass: 'bg-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.45)]',
      valueClass: 'text-emerald-300',
    },
    {
      label: 'Critical Alerts',
      value: criticalIssues,
      note: 'Immediate attention',
      icon: AlertTriangle,
      circleClass: 'bg-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.45)]',
      valueClass: criticalIssues > 0 ? 'text-rose-300' : 'text-white',
    },
    {
      label: 'Confirmations',
      value: totalConfirmations,
      note: 'Student +1 total',
      icon: Users,
      circleClass: 'bg-amber-500 shadow-[0_0_20px_rgba(245,158,11,0.45)]',
      valueClass: 'text-amber-300',
    },
  ];

  return (
    <section
      aria-label="Key campus metrics"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 lg:gap-4"
    >
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        const isLastOdd = idx === stats.length - 1;
        return (
          <div
            key={stat.label}
            className={`flex items-center gap-3 rounded-2xl border border-[#243252] bg-[#131C33] p-3.5 shadow-lg transition hover:border-[#344872] sm:gap-3.5 sm:p-4 ${
              isLastOdd ? 'col-span-2 sm:col-span-1' : ''
            }`}
          >
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white ${stat.circleClass}`}
              aria-hidden="true"
            >
              <Icon className="h-5 w-5" strokeWidth={2.2} />
            </div>
            <div className="min-w-0">
              <p
                className={`font-mono text-2xl font-bold leading-none tracking-tight tabular-nums ${stat.valueClass}`}
              >
                {stat.value}
              </p>
              <p className="mt-1 truncate text-xs font-medium text-slate-300">
                {stat.label}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-slate-400">
                {stat.note}
              </p>
            </div>
          </div>
        );
      })}
    </section>
  );
}
