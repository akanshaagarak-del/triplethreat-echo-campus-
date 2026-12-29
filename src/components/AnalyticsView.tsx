import { useMemo } from 'react';
import { APPROVED_LOCATIONS } from '../config/dsatmLocations';
import {
  CATEGORIES,
  SEVERITIES,
  STATUSES,
  type IssueReport,
} from '../types/echo';
import { CATEGORY_META, SEVERITY_META, STATUS_META } from './categoryMeta';

interface AnalyticsViewProps {
  issues: IssueReport[];
  onInspectIssue: (issue: IssueReport) => void;
}

export function AnalyticsView({ issues }: AnalyticsViewProps) {
  const analytics = useMemo(() => {
    const byCategory = CATEGORIES.map((category) => ({
      category,
      count: issues.filter((i) => i.category === category).length,
      confirmations: issues
        .filter((i) => i.category === category)
        .reduce((acc, i) => acc + i.confirmations, 0),
    })).sort((a, b) => b.count - a.count || b.confirmations - a.confirmations);

    const byLocation = APPROVED_LOCATIONS.map((location) => {
      const list = issues.filter((i) => i.location === location);
      return {
        location,
        count: list.length,
        confirmations: list.reduce((acc, i) => acc + i.confirmations, 0),
        unresolved: list.filter((i) => i.status !== 'Resolved').length,
      };
    });

    const mostReportedLocations = [...byLocation]
      .filter((l) => l.count > 0)
      .sort((a, b) => b.count - a.count || b.confirmations - a.confirmations);

    const highestConfirmedLocations = [...byLocation]
      .filter((l) => l.confirmations > 0)
      .sort((a, b) => b.confirmations - a.confirmations);

    const bySeverity = SEVERITIES.map((severity) => ({
      severity,
      count: issues.filter(
        (i) => i.status !== 'Resolved' && i.severity === severity
      ).length,
      totalCount: issues.filter((i) => i.severity === severity).length,
    }));

    const byStatus = STATUSES.map((status) => ({
      status,
      count: issues.filter((i) => i.status === status).length,
    }));

    const totalConfirmations = issues.reduce((acc, i) => acc + i.confirmations, 0);
    const resolvedCount = issues.filter((i) => i.status === 'Resolved').length;
    const resolutionRate =
      issues.length > 0 ? Math.round((resolvedCount / issues.length) * 100) : 0;

    return {
      byCategory,
      mostReportedLocations,
      highestConfirmedLocations,
      bySeverity,
      byStatus,
      totalConfirmations,
      resolvedCount,
      resolutionRate,
    };
  }, [issues]);

  const maxCatCount = Math.max(1, ...analytics.byCategory.map((c) => c.count));
  const maxLocCount = Math.max(
    1,
    ...analytics.mostReportedLocations.map((l) => l.count)
  );
  const maxLocConf = Math.max(
    1,
    ...analytics.highestConfirmedLocations.map((l) => l.confirmations)
  );

  if (issues.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#2A3A5E] bg-[#131C33] px-6 py-16 text-center">
        <h2 className="text-base font-bold text-white">
          No analytics data available yet
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Submit a campus issue or load demo data to view category, building,
          severity, and confirmation charts.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Row 1: Resolution Progress & Severity Breakdown */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Issue Resolution Statistics */}
        <section className="rounded-2xl border border-[#243252] bg-[#131C33] p-5 shadow-lg shadow-black/20 sm:p-6">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">
                Resolution Status Breakdown
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Progress across Reported, Under Review, In Progress, and Resolved
              </p>
            </div>
            <span className="font-mono text-2xl font-bold tabular-nums text-emerald-400">
              {analytics.resolutionRate}%
            </span>
          </div>

          {/* Stacked Bar */}
          <div className="mt-5 flex h-3.5 w-full overflow-hidden rounded-full bg-[#0B1222]">
            {analytics.byStatus.map((item) => {
              const pct = (item.count / issues.length) * 100;
              if (pct === 0) return null;
              return (
                <div
                  key={item.status}
                  title={`${item.status}: ${item.count}`}
                  style={{
                    width: `${pct}%`,
                    backgroundColor: STATUS_META[item.status].hex,
                  }}
                />
              );
            })}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {analytics.byStatus.map((item) => (
              <div key={item.status}>
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: STATUS_META[item.status].hex }}
                  />
                  <span>{item.status}</span>
                </div>
                <p className="mt-1 font-mono text-xl font-bold tabular-nums text-white">
                  {item.count}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Reports by Severity */}
        <section className="rounded-2xl border border-[#243252] bg-[#131C33] p-5 shadow-lg shadow-black/20 sm:p-6">
          <h2 className="text-base font-bold text-white">
            Reports by Severity
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Active unresolved counts compared with total logged issues
          </p>

          <div className="mt-5 space-y-4">
            {analytics.bySeverity.map((row) => {
              const meta = SEVERITY_META[row.severity];
              const pct = Math.round((row.totalCount / issues.length) * 100);
              return (
                <div key={row.severity}>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className={`font-semibold ${meta.textClass}`}>
                      {meta.label}
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      <strong className="text-white">{row.count}</strong>{' '}
                      active / {row.totalCount} total ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-[#0B1222]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: meta.hex,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Row 2: Category Distribution & Location Hotspots */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Distribution by Category */}
        <section className="rounded-2xl border border-[#243252] bg-[#131C33] p-5 shadow-lg shadow-black/20 sm:p-6">
          <h2 className="text-base font-bold text-white">
            Issue Distribution by Category
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Issue counts and total student confirmations per category
          </p>

          <div className="mt-5 space-y-3.5">
            {analytics.byCategory.map((row) => {
              const widthPct = Math.round((row.count / maxCatCount) * 100);
              return (
                <div key={row.category}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-200">
                      {row.category}
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      <strong className="text-white">{row.count}</strong>{' '}
                      issues · {row.confirmations} +1s
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#0B1222]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: CATEGORY_META[row.category].hex,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Most Frequently Reported Buildings */}
        <section className="rounded-2xl border border-[#243252] bg-[#131C33] p-5 shadow-lg shadow-black/20 sm:p-6">
          <h2 className="text-base font-bold text-white">
            Most Frequently Reported Locations
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Across the 11 approved DSATM buildings
          </p>

          <div className="mt-5 space-y-3.5">
            {analytics.mostReportedLocations.map((loc, idx) => {
              const widthPct = Math.round((loc.count / maxLocCount) * 100);
              const barColors = [
                '#38BDF8',
                '#A855F7',
                '#F59E0B',
                '#10B981',
                '#22D3EE',
                '#F43F5E',
              ];
              return (
                <div key={loc.location}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-200">
                      {loc.location}
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      <strong className="text-white">{loc.count}</strong>{' '}
                      {loc.count === 1 ? 'report' : 'reports'} · {loc.unresolved}{' '}
                      active
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#0B1222]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: barColors[idx % barColors.length],
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Row 3: Locations with Highest Student Confirmations */}
      <section className="rounded-2xl border border-[#243252] bg-[#131C33] p-5 shadow-lg shadow-black/20 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white">
              Locations by Total Student Confirmations
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Ranked by combined +1 confirmations indicating student impact
            </p>
          </div>
          <span className="font-mono text-xs font-semibold tabular-nums text-cyan-400">
            {analytics.totalConfirmations} total confirmations
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {analytics.highestConfirmedLocations.map((loc, idx) => {
            const widthPct = Math.round((loc.confirmations / maxLocConf) * 100);
            return (
              <div
                key={loc.location}
                className="border-t border-[#243252] pt-3"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-sm font-semibold text-white">
                    <span className="mr-1.5 font-mono text-xs text-slate-500">
                      {idx + 1}.
                    </span>
                    {loc.location}
                  </span>
                  <span className="font-mono text-base font-bold tabular-nums text-cyan-400">
                    {loc.confirmations}
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#0B1222]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2D68E6] to-[#22D3EE] transition-all duration-300"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
