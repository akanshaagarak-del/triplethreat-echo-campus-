import { useEffect } from 'react';
import {
  Calendar,
  Check,
  MapPin,
  ThumbsUp,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  SEVERITIES,
  STATUSES,
  type IssueReport,
  type Severity,
  type Status,
} from '../types/echo';
import { formatFileSize, formatFullDate } from '../utils/format';
import { CATEGORY_META, SEVERITY_META, STATUS_META } from './categoryMeta';

interface HotspotDrawerProps {
  issue: IssueReport | null;
  clientId: string;
  onClose: () => void;
  onConfirmIssue: (issueId: string) => void;
  onUpdateStatus: (issueId: string, status: Status) => void;
  onUpdateSeverity: (issueId: string, severity: Severity) => void;
  onRequestDelete: (issue: IssueReport) => void;
}

export function HotspotDrawer({
  issue,
  clientId,
  onClose,
  onConfirmIssue,
  onUpdateStatus,
  onUpdateSeverity,
  onRequestDelete,
}: HotspotDrawerProps) {
  useEffect(() => {
    if (!issue) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [issue, onClose]);

  if (!issue) return null;

  const catMeta = CATEGORY_META[issue.category];
  const CategoryIcon = catMeta.icon;
  const sevMeta = SEVERITY_META[issue.severity];
  const isResolved = issue.status === 'Resolved';
  const alreadyConfirmed = issue.confirmedBy.includes(clientId);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Issue details for ${issue.id}`}
    >
      <div
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="animate-slide-in-right relative z-10 flex h-full w-full max-w-lg flex-col border-l border-[#243252] bg-[#0E1629] text-slate-100 shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#202C49] px-4 py-4 sm:gap-4 sm:px-6 sm:py-5">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${catMeta.iconBgClass}`}
            >
              <CategoryIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                <span className="font-mono font-semibold text-cyan-300">
                  {issue.id}
                </span>
                <span aria-hidden="true">·</span>
                <span
                  className={`font-semibold ${
                    isResolved ? 'text-emerald-400' : sevMeta.textClass
                  }`}
                >
                  {isResolved ? 'Resolved' : `${sevMeta.label} Severity`}
                </span>
                <span aria-hidden="true">·</span>
                <span>{issue.isSample ? 'Demo Sample' : 'Student Report'}</span>
              </div>
              <h2 className="mt-1 text-lg font-bold tracking-tight text-white">
                {issue.category}
              </h2>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-300">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-400" />
                <span>
                  {issue.location}
                  {issue.locationDetail ? ` — ${issue.locationDetail}` : ''}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close issue details"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#2A3A5E] bg-[#16213A] text-slate-300 transition hover:bg-[#1E2C4D] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="echo-scroll flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:space-y-6 sm:px-6 sm:py-5">
          {/* Collective +1 Confirmation Box */}
          <div className="rounded-xl border border-[#263554] bg-[#131D35] p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-500/20 text-cyan-300">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-mono text-2xl font-bold leading-none tabular-nums text-white">
                    {issue.confirmations}
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {issue.confirmations === 1
                      ? 'Student reported this issue'
                      : 'Students affected / confirmed'}
                  </p>
                </div>
              </div>

              {!isResolved && (
                <button
                  type="button"
                  disabled={alreadyConfirmed}
                  onClick={() => onConfirmIssue(issue.id)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    alreadyConfirmed
                      ? 'cursor-default border border-cyan-400/35 bg-cyan-500/15 text-cyan-200'
                      : 'bg-cyan-500 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.28)] hover:bg-cyan-400'
                  }`}
                >
                  {alreadyConfirmed ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Confirmed (+1)</span>
                    </>
                  ) : (
                    <>
                      <ThumbsUp className="h-4 w-4" />
                      <span>+1 — Me Too</span>
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-xs font-semibold text-slate-400">Description</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-100">
              {issue.description}
            </p>
          </div>

          {/* Photo Attachment */}
          {issue.photo && (
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-400">
                  Attached Photograph
                </h3>
                <span className="font-mono text-[11px] text-slate-500">
                  {formatFileSize(issue.photo.sizeBytes)}
                </span>
              </div>
              <div className="mt-2 overflow-hidden rounded-xl border border-[#263554] bg-[#0A1120]">
                <img
                  src={issue.photo.dataUrl}
                  alt={`Uploaded photo for ${issue.id} at ${issue.location}`}
                  referrerPolicy="no-referrer"
                  className="max-h-72 w-full object-contain"
                />
              </div>
              <p className="mt-1.5 truncate text-[11px] text-slate-500">
                {issue.photo.fileName}
              </p>
            </div>
          )}

          {/* Admin Controls */}
          <div className="border-t border-[#202C49] pt-5">
            <h3 className="text-xs font-semibold text-slate-400">
              Administration Controls
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="drawer-status"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Resolution Status
                </label>
                <select
                  id="drawer-status"
                  value={issue.status}
                  onChange={(e) => onUpdateStatus(issue.id, e.target.value as Status)}
                  className={`min-h-[40px] w-full rounded-lg border px-3 text-sm font-semibold focus:border-cyan-400 focus:outline-none ${STATUS_META[issue.status].selectClass}`}
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="drawer-severity"
                  className="mb-1.5 block text-xs font-medium text-slate-300"
                >
                  Severity Level
                </label>
                <select
                  id="drawer-severity"
                  value={issue.severity}
                  onChange={(e) =>
                    onUpdateSeverity(issue.id, e.target.value as Severity)
                  }
                  className="min-h-[40px] w-full rounded-lg border border-[#2A3A5E] bg-[#131D35] px-3 text-sm font-semibold text-white focus:border-cyan-400 focus:outline-none"
                >
                  {SEVERITIES.map((sev) => (
                    <option key={sev} value={sev}>
                      {sev}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Metadata Timeline */}
          <div className="border-t border-[#202C49] pt-5 text-xs text-slate-300">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
              <div>
                <dt className="text-slate-500">Reported on</dt>
                <dd className="mt-0.5 flex items-center gap-1.5 font-medium text-slate-200">
                  <Calendar className="h-3.5 w-3.5 text-slate-500" />
                  <span>{formatFullDate(issue.createdAt)}</span>
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Last updated</dt>
                <dd className="mt-0.5 font-medium text-slate-200">
                  {formatFullDate(issue.updatedAt)}
                </dd>
              </div>
              {issue.resolvedAt && (
                <div className="col-span-2">
                  <dt className="text-slate-500">Resolved on</dt>
                  <dd className="mt-0.5 font-medium text-emerald-400">
                    {formatFullDate(issue.resolvedAt)}
                  </dd>
                </div>
              )}
              {issue.matchedKeywords.length > 0 && (
                <div className="col-span-2">
                  <dt className="text-slate-500">Detection keywords</dt>
                  <dd className="mt-0.5 font-mono text-[11px] text-cyan-300">
                    {issue.matchedKeywords.join(', ')}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#202C49] bg-[#0B1224] px-4 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:px-6">
          <button
            type="button"
            onClick={() => onRequestDelete(issue)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/15"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Issue</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] rounded-lg border border-[#2A3A5E] bg-[#16213A] px-4 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-[#1E2C4D] hover:text-white"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
