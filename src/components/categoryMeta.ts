import {
  Building2,
  Droplets,
  HelpCircle,
  MonitorCheck,
  ShowerHead,
  Sparkles,
  Wifi,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Category, Severity, Status } from '../types/echo';

export interface CategoryVisualMeta {
  icon: LucideIcon;
  hex: string;
  textClass: string;
  iconBgClass: string;
  shortLabel: string;
}

export const CATEGORY_META: Record<Category, CategoryVisualMeta> = {
  'Water Supply': {
    icon: Droplets,
    hex: '#38BDF8',
    textClass: 'text-sky-300',
    iconBgClass: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    shortLabel: 'WATER',
  },
  Electricity: {
    icon: Zap,
    hex: '#FBBF24',
    textClass: 'text-amber-300',
    iconBgClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    shortLabel: 'POWER',
  },
  'Wi-Fi & Internet': {
    icon: Wifi,
    hex: '#A855F7',
    textClass: 'text-purple-300',
    iconBgClass: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
    shortLabel: 'WI-FI',
  },
  Cleanliness: {
    icon: Sparkles,
    hex: '#FACC15',
    textClass: 'text-yellow-300',
    iconBgClass: 'bg-yellow-500/15 text-yellow-300 border-yellow-400/30',
    shortLabel: 'WASTE',
  },
  'Washroom Maintenance': {
    icon: ShowerHead,
    hex: '#22D3EE',
    textClass: 'text-cyan-300',
    iconBgClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
    shortLabel: 'WASHROOM',
  },
  Infrastructure: {
    icon: Building2,
    hex: '#FB923C',
    textClass: 'text-orange-300',
    iconBgClass: 'bg-orange-500/15 text-orange-300 border-orange-400/30',
    shortLabel: 'INFRA',
  },
  'Classroom Maintenance': {
    icon: MonitorCheck,
    hex: '#60A5FA',
    textClass: 'text-blue-300',
    iconBgClass: 'bg-blue-500/15 text-blue-300 border-blue-400/30',
    shortLabel: 'CLASSROOM',
  },
  Other: {
    icon: HelpCircle,
    hex: '#94A3B8',
    textClass: 'text-slate-300',
    iconBgClass: 'bg-slate-500/15 text-slate-300 border-slate-400/25',
    shortLabel: 'OTHER',
  },
};

export const SEVERITY_META: Record<
  Severity,
  {
    label: string;
    hex: string;
    glowHex: string;
    textClass: string;
    softBgClass: string;
    borderClass: string;
    dotColor: string;
    calloutBg: string;
  }
> = {
  Critical: {
    label: 'Critical',
    hex: '#EF4444',
    glowHex: '#FF3B30',
    textClass: 'text-rose-400',
    softBgClass: 'bg-rose-500/15',
    borderClass: 'border-rose-500/35',
    dotColor: '#EF4444',
    calloutBg: 'rgba(127, 29, 29, 0.88)',
  },
  High: {
    label: 'High',
    hex: '#F59E0B',
    glowHex: '#FF9F0A',
    textClass: 'text-amber-400',
    softBgClass: 'bg-amber-500/15',
    borderClass: 'border-amber-500/35',
    dotColor: '#F59E0B',
    calloutBg: 'rgba(120, 53, 15, 0.88)',
  },
  Medium: {
    label: 'Medium',
    hex: '#A855F7',
    glowHex: '#C084FC',
    textClass: 'text-violet-300',
    softBgClass: 'bg-violet-500/15',
    borderClass: 'border-violet-500/35',
    dotColor: '#A855F7',
    calloutBg: 'rgba(76, 29, 149, 0.88)',
  },
};

export const STATUS_META: Record<
  Status,
  {
    label: string;
    hex: string;
    textClass: string;
    softBgClass: string;
    selectClass: string;
  }
> = {
  Reported: {
    label: 'Reported',
    hex: '#64748B',
    textClass: 'text-slate-300',
    softBgClass: 'bg-slate-500/15',
    selectClass: 'bg-[#121F36] border-slate-600/70 text-slate-200',
  },
  'Under Review': {
    label: 'Under Review',
    hex: '#38BDF8',
    textClass: 'text-sky-300',
    softBgClass: 'bg-sky-500/15',
    selectClass: 'bg-sky-500/15 border-sky-400/35 text-sky-200',
  },
  'In Progress': {
    label: 'In Progress',
    hex: '#F59E0B',
    textClass: 'text-amber-300',
    softBgClass: 'bg-amber-500/15',
    selectClass: 'bg-amber-500/15 border-amber-400/35 text-amber-200',
  },
  Resolved: {
    label: 'Resolved',
    hex: '#10B981',
    textClass: 'text-emerald-300',
    softBgClass: 'bg-emerald-500/15',
    selectClass: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200',
  },
};

export function getMapHotspotColor(
  severity: Severity,
  status: Status,
  category?: Category
): string {
  if (status === 'Resolved') return '#10B981';
  if (severity === 'Critical') return '#EF4444';
  if (severity === 'High') return '#F59E0B';
  if (category === 'Wi-Fi & Internet') return '#A855F7';
  if (category === 'Cleanliness') return '#EAB308';
  return '#F59E0B';
}
