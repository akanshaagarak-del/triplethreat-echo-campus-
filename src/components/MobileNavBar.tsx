import {
  BarChart3,
  ClipboardList,
  Info,
  LayoutDashboard,
  PlusCircle,
} from 'lucide-react';
import type { NavTab } from '../types/echo';

interface MobileNavBarProps {
  activeTab: NavTab;
  activeIssueCount: number;
  onSelectTab: (tab: NavTab) => void;
}

const MOBILE_ITEMS: ReadonlyArray<{
  id: NavTab;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Map', icon: LayoutDashboard },
  { id: 'report', label: 'Report', icon: PlusCircle },
  { id: 'issues', label: 'Issues', icon: ClipboardList },
  { id: 'analytics', label: 'Stats', icon: BarChart3 },
  { id: 'about', label: 'About', icon: Info },
];

export function MobileNavBar({
  activeTab,
  activeIssueCount,
  onSelectTab,
}: MobileNavBarProps) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[#1E2942] bg-[#0B1124]/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      <div className="grid grid-cols-5">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-semibold transition ${
                isActive ? 'text-cyan-300' : 'text-slate-400 active:text-white'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-gradient-to-r from-[#2D68E6] to-cyan-400"
                />
              )}
              <span className="relative flex items-center justify-center">
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.3 : 1.9} />
                {item.id === 'issues' && activeIssueCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-blue-600 px-1 font-mono text-[9px] font-bold text-white shadow">
                    {activeIssueCount > 99 ? '99+' : activeIssueCount}
                  </span>
                )}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
