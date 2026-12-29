import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Lightbulb,
  ThumbsUp,
  Zap,
} from 'lucide-react';
import type { ActivityEvent, IssueReport } from '../types/echo';
import { formatRelativeTime } from '../utils/format';
import { CATEGORY_META, SEVERITY_META } from './categoryMeta';

interface IntelligenceRailProps {
  priorityIssues: IssueReport[];
  activities: ActivityEvent[];
  onInspectIssue: (issue: IssueReport) => void;
  onInspectById: (issueId: string) => void;
  onViewAllIssues: () => void;
}

export function IntelligenceRail({
  priorityIssues,
  activities,
  onInspectIssue,
  onInspectById,
  onViewAllIssues,
}: IntelligenceRailProps) {
  const topIssue = priorityIssues[0] ?? null;
  const otherIssues = priorityIssues.slice(1, 4);

  const getActivityIcon = (type: ActivityEvent['type']) => {
    switch (type) {
      case 'resolved':
        return <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />;
      case 'confirmed':
        return <ThumbsUp className="h-3.5 w-3.5 text-cyan-400" />;
      case 'severity_changed':
        return <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />;
      default:
        return <Clock className="h-3.5 w-3.5 text-blue-400" />;
    }
  };

  return (
    <div className="flex h-full flex-col gap-4">
      {/* ECHO Insights Spotlight Card (matching right rail of dashboard reference) */}
      <div className="rounded-2xl border border-[#243252] bg-[#131C33] p-4 shadow-lg">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-amber-400" />
            <h2 className="text-sm font-bold text-white">ECHO Insights</h2>
          </div>
          <button
            type="button"
            onClick={onViewAllIssues}
            className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300 transition hover:text-cyan-200"
          >
            <span>All</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        {/* Highlighted Top Hotspot */}
        {topIssue ? (
          <div className="mt-3 rounded-xl border border-rose-500/35 bg-gradient-to-br from-rose-950/55 to-[#1B162C] p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-2.5">
                {(() => {
                  const Icon = CATEGORY_META[topIssue.category].icon;
                  return (
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${CATEGORY_META[topIssue.category].iconBgClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                  );
                })()}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {topIssue.category}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {topIssue.location} ·{' '}
                    <span className="font-mono font-semibold text-rose-300">
                      {topIssue.confirmations} affected
                    </span>
                  </p>
                </div>
              </div>
              <span
                className={`shrink-0 text-[11px] font-semibold ${SEVERITY_META[topIssue.severity].textClass}`}
              >
                {topIssue.severity}
              </span>
            </div>

            <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-300">
              {topIssue.description}
            </p>

            <button
              type="button"
              onClick={() => onInspectIssue(topIssue)}
              className="mt-3 inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-lg bg-[#233252] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-600"
            >
              <span>View Report Details</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <p className="mt-3 text-xs text-slate-400">
            No active priority alerts right now.
          </p>
        )}

        {/* Other Active Alerts */}
        {otherIssues.length > 0 && (
          <div className="mt-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
              <Zap className="h-3.5 w-3.5 text-amber-400" />
              <span>Other Alerts</span>
            </div>
            <ul className="mt-2.5 divide-y divide-[#202C49]">
              {otherIssues.map((issue) => {
                const Icon = CATEGORY_META[issue.category].icon;
                return (
                  <li
                    key={issue.id}
                    className="flex items-center justify-between gap-2.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${CATEGORY_META[issue.category].iconBgClass}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-white">
                          {issue.category} · {issue.location}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {issue.confirmations} affected ·{' '}
                          <span className={SEVERITY_META[issue.severity].textClass}>
                            {issue.severity}
                          </span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onInspectIssue(issue)}
                      className="shrink-0 rounded-lg border border-[#2B3B5E] bg-[#192440] px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:text-white"
                    >
                      View
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* Recent Activity Feed */}
      <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-[#243252] bg-[#131C33] shadow-lg">
        <div className="border-b border-[#202C49] px-4 py-3">
          <h2 className="text-sm font-bold text-white">Recent Activity</h2>
        </div>

        {activities.length === 0 ? (
          <div className="px-4 py-6 text-center text-xs text-slate-400">
            Reports, +1 confirmations, and resolutions will appear here.
          </div>
        ) : (
          <ul className="echo-scroll max-h-[210px] divide-y divide-[#202C49] overflow-y-auto">
            {activities.slice(0, 7).map((act) => (
              <li key={act.id}>
                <button
                  type="button"
                  onClick={() => onInspectById(act.issueId)}
                  className="flex w-full items-start gap-2.5 px-4 py-2.5 text-left transition hover:bg-[#192440]"
                >
                  <span className="mt-0.5 shrink-0">{getActivityIcon(act.type)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs leading-snug text-slate-200">{act.message}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      <span className="font-mono text-cyan-300/80">{act.issueId}</span>
                      <span className="mx-1.5">·</span>
                      {formatRelativeTime(act.timestamp)}
                    </p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
