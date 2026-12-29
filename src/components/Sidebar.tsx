import {
  BarChart3,
  ClipboardList,
  Database,
  Info,
  LayoutDashboard,
  PlusCircle,
  RotateCcw,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { NavTab } from '../types/echo';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeIssueCount: number;
  criticalCount: number;
  totalIssues: number;
  hasOnlyUserIssues?: boolean;
  onLoadSamples?: () => void;
  onRequestReset?: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: ReadonlyArray<{
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'report', label: 'Report an Issue', icon: PlusCircle },
  { id: 'issues', label: 'Issue Manager', icon: ClipboardList },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'about', label: 'About', icon: Info },
];

function SidebarContent({
  activeTab,
  onSelectTab,
  activeIssueCount,
  criticalCount,
  totalIssues,
  hasOnlyUserIssues,
  onLoadSamples,
  onRequestReset,
  onCloseMobile,
}: Omit<SidebarProps, 'mobileOpen'>) {
  return (
    <div className="flex h-full flex-col justify-between border-r border-[#1E2942] bg-[#0B1124] text-slate-200">
      <div>
        {/* Brand Lockup */}
        <div className="flex h-16 items-center justify-between border-b border-[#1E2942] px-5">
          <button
            type="button"
            onClick={() => {
              onSelectTab('dashboard');
              onCloseMobile();
            }}
            className="flex items-center gap-3 text-left"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/25 to-cyan-400/20 ring-1 ring-inset ring-cyan-400/40 shadow-[0_0_16px_rgba(34,211,238,0.2)]">
              <svg viewBox="0 0 32 32" className="h-5 w-5" aria-hidden="true">
                <circle
                  cx="16"
                  cy="16"
                  r="11"
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="1.6"
                  strokeOpacity="0.5"
                  strokeDasharray="3.5 3"
                />
                <circle cx="16" cy="16" r="6.5" fill="none" stroke="#22D3EE" strokeWidth="2" />
                <circle cx="16" cy="16" r="2.7" fill="#FFFFFF" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="font-display text-[17px] font-bold tracking-tight text-white">
                ECHO
              </p>
              <p className="truncate text-[11px] font-medium text-slate-400">
                Campus Intelligence
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-800 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links (Vibrant blue active state matching dashboard reference) */}
        <nav className="space-y-1.5 px-3 py-5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex min-h-[42px] w-full items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition ${
                  isActive
                    ? 'bg-gradient-to-r from-[#2D68E6] to-[#3B82F6] text-white shadow-[0_6px_20px_rgba(45,104,230,0.35)]'
                    : 'text-slate-300 hover:bg-[#161F38] hover:text-white'
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <Icon
                    className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                      isActive ? 'text-white' : 'text-slate-400 group-hover:text-cyan-300'
                    }`}
                  />
                  <span className="truncate whitespace-nowrap">{item.label}</span>
                </span>
                {item.id === 'issues' && activeIssueCount > 0 && (
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums ${
                      isActive ? 'text-blue-100' : 'text-cyan-300'
                    }`}
                  >
                    {activeIssueCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Compact Summary */}
        <div className="mx-3 mt-1 border-t border-[#1E2942] px-2.5 pt-5">
          <p className="text-xs font-medium text-slate-400">Stored Records</p>
          <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-400">Total</p>
              <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-white">
                {totalIssues}
              </p>
            </div>
            <div>
              <p className="text-slate-400">Critical</p>
              <p
                className={`mt-0.5 font-mono text-lg font-bold tabular-nums ${
                  criticalCount > 0 ? 'text-rose-400' : 'text-slate-200'
                }`}
              >
                {criticalCount}
              </p>
            </div>
          </div>
        </div>
        {/* Mobile Demo Controls (hidden on desktop where Header already shows them) */}
        {(onLoadSamples || onRequestReset) && (
          <div className="mx-3 mt-4 space-y-2 border-t border-[#1E2942] pt-4 md:hidden">
            {onLoadSamples && (totalIssues === 0 || hasOnlyUserIssues) && (
              <button
                type="button"
                onClick={() => {
                  onLoadSamples();
                  onCloseMobile();
                }}
                className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[#263554] bg-[#131C33] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:bg-[#192440]"
              >
                <Database className="h-3.5 w-3.5 text-cyan-400" />
                <span>Load Demo Data</span>
              </button>
            )}
            {onRequestReset && totalIssues > 0 && (
              <button
                type="button"
                onClick={() => {
                  onRequestReset();
                  onCloseMobile();
                }}
                className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[#263554] bg-[#131C33] px-3 py-2 text-xs font-medium text-rose-300 transition hover:border-rose-500/45 hover:bg-rose-500/15"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Demo Data</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Footer note */}
      <div className="border-t border-[#1E2942] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-400">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <div>
            <p className="font-medium text-slate-200">DSATM Bengaluru</p>
            <p className="mt-0.5 text-[11px] text-emerald-400/90">
              Live synced across devices.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Sidebar(props: SidebarProps) {
  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        <SidebarContent {...props} />
      </aside>

      {props.mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-slate-950/75 backdrop-blur-sm"
            onClick={props.onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[82vw] shadow-2xl">
            <SidebarContent {...props} />
          </div>
        </div>
      )}
    </>
  );
}
