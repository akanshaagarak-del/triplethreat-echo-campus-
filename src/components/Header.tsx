import { Database, Menu, Plus, RotateCcw } from 'lucide-react';
import type { NavTab } from '../types/echo';

interface HeaderProps {
  activeTab: NavTab;
  totalIssues: number;
  hasOnlyUserIssues: boolean;
  onOpenMobileMenu: () => void;
  onNavigateReport: () => void;
  onLoadSamples: () => void;
  onRequestReset: () => void;
}

const TAB_TITLES: Record<NavTab, { title: string; subtitle: string }> = {
  dashboard: {
    title: 'Welcome to ECHO',
    subtitle: 'Live campus intelligence across DSATM Bengaluru',
  },
  report: {
    title: 'Report an Issue',
    subtitle: 'Submit anonymously with duplicate detection and photo evidence',
  },
  issues: {
    title: 'Issue Manager',
    subtitle: 'Search, filter, confirm, and resolve campus complaints',
  },
  analytics: {
    title: 'Campus Analytics',
    subtitle: 'Category, location, severity, and student confirmation trends',
  },
  about: {
    title: 'About ECHO',
    subtitle: 'Duplicate detection, 11 approved buildings, and storage architecture',
  },
};

export function Header({
  activeTab,
  totalIssues,
  hasOnlyUserIssues,
  onOpenMobileMenu,
  onNavigateReport,
  onLoadSamples,
  onRequestReset,
}: HeaderProps) {
  const meta = TAB_TITLES[activeTab];

  return (
    <header className="sticky top-0 z-20 border-b border-[#1E2942] bg-[#0B1124]/92 backdrop-blur supports-[backdrop-filter]:bg-[#0B1124]/82">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#263554] bg-[#131C33] text-slate-200 transition hover:bg-[#1A2644] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-white sm:text-xl">
              {meta.title}
            </h1>
            <p className="hidden truncate text-xs text-slate-400 sm:block">
              {meta.subtitle}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {(totalIssues === 0 || hasOnlyUserIssues) && (
            <button
              type="button"
              onClick={onLoadSamples}
              className="hidden min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#263554] bg-[#131C33] px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:border-cyan-400/50 hover:bg-[#192440] sm:inline-flex"
            >
              <Database className="h-3.5 w-3.5 text-cyan-400" />
              <span>Load Demo Data</span>
            </button>
          )}

          {totalIssues > 0 && (
            <button
              type="button"
              onClick={onRequestReset}
              title="Clear all saved local data"
              className="hidden min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#263554] bg-[#131C33] px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-500/45 hover:bg-rose-500/15 hover:text-rose-200 md:inline-flex"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo</span>
            </button>
          )}

          {activeTab !== 'report' && (
            <button
              type="button"
              onClick={onNavigateReport}
              className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-gradient-to-r from-blue-600 to-cyan-500 px-3 py-2 text-xs font-semibold text-white shadow-[0_4px_18px_rgba(37,99,235,0.35)] transition hover:from-blue-500 hover:to-cyan-400 sm:px-4 sm:text-[13px]"
            >
              <Plus className="h-4 w-4" />
              <span className="sm:hidden">Report</span>
              <span className="hidden sm:inline">Report Issue</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
