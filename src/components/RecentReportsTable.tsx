import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Image as ImageIcon,
  List,
  Search,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { APPROVED_LOCATIONS } from '../config/dsatmLocations';
import {
  CATEGORIES,
  SEVERITIES,
  STATUSES,
  type CampusLocationId,
  type CategoryFilter,
  type IssueReport,
  type Severity,
  type Status,
} from '../types/echo';
import { formatRelativeTime } from '../utils/format';
import { CATEGORY_META, SEVERITY_META, STATUS_META } from './categoryMeta';

interface RecentReportsTableProps {
  issues: IssueReport[];
  clientId: string;
  showFilters?: boolean;
  maxRows?: number;
  title?: string;
  subtitle?: string;
  onViewAll?: () => void;
  onInspectIssue: (issue: IssueReport) => void;
  onConfirmIssue: (issueId: string) => void;
  onUpdateStatus: (issueId: string, status: Status) => void;
  onRequestDelete: (issue: IssueReport) => void;
}

export function RecentReportsTable({
  issues,
  clientId,
  showFilters = false,
  maxRows,
  title = 'Recent Reports',
  subtitle,
  onViewAll,
  onInspectIssue,
  onConfirmIssue,
  onUpdateStatus,
  onRequestDelete,
}: RecentReportsTableProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState<'All' | CampusLocationId>('All');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [severityFilter, setSeverityFilter] = useState<'All' | Severity>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | Status>('All');

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = issues
      .filter((issue) => {
        if (locationFilter !== 'All' && issue.location !== locationFilter) return false;
        if (categoryFilter !== 'All' && issue.category !== categoryFilter) return false;
        if (severityFilter !== 'All' && issue.severity !== severityFilter) return false;
        if (statusFilter !== 'All' && issue.status !== statusFilter) return false;
        if (q) {
          const hay = `${issue.id} ${issue.location} ${issue.locationDetail ?? ''} ${issue.category} ${issue.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    return maxRows ? list.slice(0, maxRows) : list;
  }, [issues, searchQuery, locationFilter, categoryFilter, severityFilter, statusFilter, maxRows]);

  const hasFilters =
    searchQuery.trim() !== '' ||
    locationFilter !== 'All' ||
    categoryFilter !== 'All' ||
    severityFilter !== 'All' ||
    statusFilter !== 'All';

  const clearFilters = () => {
    setSearchQuery('');
    setLocationFilter('All');
    setCategoryFilter('All');
    setSeverityFilter('All');
    setStatusFilter('All');
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-[#243252] bg-[#131C33] shadow-lg">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[#202C49] px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <List className="h-4 w-4 text-cyan-400" />
              <h2 className="text-[15px] font-bold tracking-tight text-white">
                {title}
              </h2>
            </div>
            {subtitle && (
              <p className="mt-0.5 text-xs text-slate-400">{subtitle}</p>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs font-medium tabular-nums text-slate-400">
              {filteredIssues.length} of {issues.length}
            </span>
            {onViewAll && (
              <button
                type="button"
                onClick={onViewAll}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 transition hover:text-cyan-300"
              >
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Full Search & Multi-Filter Bar */}
        {showFilters && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-6">
            <div className="relative sm:col-span-2">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search ID, location, keyword..."
                aria-label="Search issues"
                className="min-h-[38px] w-full rounded-lg border border-[#2A3A5E] bg-[#0B1224] pl-9 pr-3 text-xs text-white placeholder:text-slate-500 transition focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <select
              aria-label="Filter by building"
              value={locationFilter}
              onChange={(e) =>
                setLocationFilter(e.target.value as 'All' | CampusLocationId)
              }
              className="min-h-[38px] rounded-lg border border-[#2A3A5E] bg-[#0B1224] px-2.5 text-xs font-medium text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="All">All Buildings</option>
              {APPROVED_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
              className="min-h-[38px] rounded-lg border border-[#2A3A5E] bg-[#0B1224] px-2.5 text-xs font-medium text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'All' | Severity)}
              className="min-h-[38px] rounded-lg border border-[#2A3A5E] bg-[#0B1224] px-2.5 text-xs font-medium text-slate-200 focus:border-cyan-400 focus:outline-none"
            >
              <option value="All">All Severities</option>
              {SEVERITIES.map((sev) => (
                <option key={sev} value={sev}>
                  {sev}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'All' | Status)}
                className="min-h-[38px] flex-1 rounded-lg border border-[#2A3A5E] bg-[#0B1224] px-2.5 text-xs font-medium text-slate-200 focus:border-cyan-400 focus:outline-none"
              >
                <option value="All">All Statuses</option>
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-[38px] rounded-lg px-2.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/15"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {filteredIssues.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-sm font-semibold text-white">
            No issues match your current view
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {hasFilters
              ? 'Try clearing your search or filter selections.'
              : 'Submit a new campus issue or load demo data to get started.'}
          </p>
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="mt-4 min-h-[36px] rounded-lg border border-[#2B3B5E] bg-[#192440] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#223156]"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="echo-scroll hidden overflow-x-auto md:block">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#202C49] bg-[#0F172B] text-xs font-semibold text-slate-400">
                  <th className="px-5 py-3">Issue</th>
                  <th className="px-3 py-3">Location</th>
                  <th className="px-3 py-3">Severity</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-3 py-3 text-right">+1 Count</th>
                  <th className="px-3 py-3">Updated</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1D2842]">
                {filteredIssues.map((issue) => {
                  const Icon = CATEGORY_META[issue.category].icon;
                  const alreadyConfirmed = issue.confirmedBy.includes(clientId);
                  const isResolved = issue.status === 'Resolved';
                  return (
                    <tr
                      key={issue.id}
                      onClick={() => onInspectIssue(issue)}
                      className="cursor-pointer transition-colors hover:bg-[#192440]"
                    >
                      <td className="max-w-[290px] px-5 py-3.5">
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${CATEGORY_META[issue.category].iconBgClass}`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-white">
                              {issue.description}
                            </p>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                              <span className="font-mono font-medium text-cyan-300/90">
                                {issue.id}
                              </span>
                              <span>·</span>
                              <span>{issue.category}</span>
                              {issue.photo && (
                                <>
                                  <span>·</span>
                                  <span title="Photo attached" className="text-emerald-400">
                                    <ImageIcon className="h-3 w-3" />
                                  </span>
                                </>
                              )}
                              {issue.isSample && (
                                <>
                                  <span>·</span>
                                  <span>Demo</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5">
                        <p className="font-medium text-slate-200">{issue.location}</p>
                        {issue.locationDetail && (
                          <p className="max-w-[130px] truncate text-[11px] text-slate-400">
                            {issue.locationDetail}
                          </p>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5">
                        <span
                          className={`font-semibold ${
                            isResolved
                              ? 'text-slate-400'
                              : SEVERITY_META[issue.severity].textClass
                          }`}
                        >
                          {issue.severity}
                        </span>
                      </td>

                      <td
                        className="whitespace-nowrap px-3 py-3.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <select
                          aria-label={`Change status for ${issue.id}`}
                          value={issue.status}
                          onChange={(e) =>
                            onUpdateStatus(issue.id, e.target.value as Status)
                          }
                          className={`min-h-[30px] rounded-md border px-2 py-1 text-xs font-semibold focus:border-cyan-400 focus:outline-none ${STATUS_META[issue.status].selectClass}`}
                        >
                          {STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5 text-right">
                        <span className="font-mono text-sm font-bold tabular-nums text-cyan-300">
                          {issue.confirmations}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-3 py-3.5 text-slate-400">
                        {formatRelativeTime(issue.updatedAt)}
                      </td>

                      <td
                        className="whitespace-nowrap px-5 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          {!isResolved && (
                            <button
                              type="button"
                              disabled={alreadyConfirmed}
                              onClick={() => onConfirmIssue(issue.id)}
                              title={alreadyConfirmed ? 'Already confirmed' : 'Confirm (+1)'}
                              className={`inline-flex min-h-[30px] items-center gap-1 rounded-md border px-2.5 text-xs font-semibold transition ${
                                alreadyConfirmed
                                  ? 'cursor-default border-cyan-400/35 bg-cyan-500/15 text-cyan-200'
                                  : 'border-[#2D3F66] bg-[#192440] text-slate-200 hover:border-cyan-400 hover:bg-cyan-500/20 hover:text-cyan-200'
                              }`}
                            >
                              {alreadyConfirmed ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : (
                                <ThumbsUp className="h-3.5 w-3.5" />
                              )}
                              <span>+1</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onRequestDelete(issue)}
                            aria-label={`Delete ${issue.id}`}
                            title="Delete issue"
                            className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-md text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <ul className="divide-y divide-[#1D2842] md:hidden">
            {filteredIssues.map((issue) => {
              const Icon = CATEGORY_META[issue.category].icon;
              const alreadyConfirmed = issue.confirmedBy.includes(clientId);
              const isResolved = issue.status === 'Resolved';
              return (
                <li
                  key={issue.id}
                  onClick={() => onInspectIssue(issue)}
                  className="space-y-3 px-4 py-4 transition active:bg-[#192440]"
                >
                  <div className="flex items-start justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${CATEGORY_META[issue.category].iconBgClass}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-slate-400">
                        <span className="font-mono font-semibold text-cyan-300">
                          {issue.id}
                        </span>
                        <span>·</span>
                        <span className="truncate font-medium text-slate-200">
                          {issue.location}
                        </span>
                        {issue.photo && (
                          <span title="Photo attached" className="text-emerald-400">
                            <ImageIcon className="h-3 w-3" />
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 font-semibold ${
                        isResolved ? 'text-emerald-400' : SEVERITY_META[issue.severity].textClass
                      }`}
                    >
                      {isResolved ? 'Resolved' : issue.severity}
                    </span>
                  </div>

                  <p className="text-sm font-medium leading-snug text-white">
                    {issue.description}
                  </p>

                  <div
                    className="flex flex-wrap items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <select
                      aria-label={`Change status for ${issue.id}`}
                      value={issue.status}
                      onChange={(e) =>
                        onUpdateStatus(issue.id, e.target.value as Status)
                      }
                      className={`min-h-[38px] rounded-md border px-2.5 py-1 text-xs font-semibold focus:border-cyan-400 focus:outline-none ${STATUS_META[issue.status].selectClass}`}
                    >
                      {STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1.5">
                      <span className="mr-1 font-mono text-xs font-bold text-cyan-300">
                        {issue.confirmations}
                      </span>
                      {!isResolved && (
                        <button
                          type="button"
                          disabled={alreadyConfirmed}
                          onClick={() => onConfirmIssue(issue.id)}
                          className={`inline-flex min-h-[38px] items-center gap-1 rounded-md border px-3 text-xs font-semibold transition ${
                            alreadyConfirmed
                              ? 'border-cyan-400/35 bg-cyan-500/15 text-cyan-200'
                              : 'border-[#2D3F66] bg-[#192440] text-white active:bg-cyan-500/20'
                          }`}
                        >
                          {alreadyConfirmed ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <ThumbsUp className="h-3.5 w-3.5" />
                          )}
                          <span>+1</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRequestDelete(issue)}
                        aria-label={`Delete ${issue.id}`}
                        className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-md border border-[#263554] bg-[#0B1224] text-slate-400 transition active:bg-rose-500/20 active:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
