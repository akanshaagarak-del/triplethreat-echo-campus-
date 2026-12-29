import { useEffect, useMemo, useRef, useState, type PointerEvent, type WheelEvent } from 'react';
import {
  ArrowRight,
  Check,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  ThumbsUp,
  X,
} from 'lucide-react';
import {
  CAMPUS_TREE_CLUSTERS,
  DSATM_LOCATIONS,
  DSATM_MAP_VIEWBOX,
  LOCATION_MAP,
  type CampusLocationId,
  type DsatmLocation,
} from '../config/dsatmLocations';
import {
  CATEGORIES,
  SEVERITIES,
  STATUSES,
  type CategoryFilter,
  type IssueReport,
  type Severity,
  type Status,
} from '../types/echo';
import { formatRelativeTime } from '../utils/format';
import {
  CATEGORY_META,
  SEVERITY_META,
  STATUS_META,
  getMapHotspotColor,
} from './categoryMeta';

interface CampusMapProps {
  issues: IssueReport[];
  selectedIssueId: string | null;
  clientId: string;
  onSelectIssue: (issue: IssueReport | null) => void;
  onInspectIssue: (issue: IssueReport) => void;
  onConfirmIssue: (issueId: string) => void;
}

interface PositionedMarker {
  issue: IssueReport;
  x: number;
  y: number;
  color: string;
  isResolved: boolean;
  isCritical: boolean;
  isTopForBuilding: boolean;
  calloutOffset: { dx: number; dy: number };
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.4;

function getMarkerOffset(index: number, total: number): { dx: number; dy: number } {
  if (total <= 1) return { dx: 0, dy: 0 };
  if (total === 2) return index === 0 ? { dx: -16, dy: 0 } : { dx: 16, dy: 0 };
  if (total === 3) {
    return [
      { dx: -20, dy: 4 },
      { dx: 0, dy: -10 },
      { dx: 20, dy: 4 },
    ][index];
  }
  const angle = (index / total) * Math.PI * 2 - Math.PI / 2;
  return { dx: Math.cos(angle) * 20, dy: Math.sin(angle) * 14 };
}

function getTreeFill(tone: 0 | 1 | 2 | 3) {
  switch (tone) {
    case 0:
      return { base: '#123121', hi: '#1C482E' };
    case 1:
      return { base: '#183D28', hi: '#255B38' };
    case 2:
      return { base: '#214B2F', hi: '#326F43' };
    default:
      return { base: '#1B3A24', hi: '#2B5936' };
  }
}

function getRoofGradientId(style: DsatmLocation['roofStyle']): string {
  if (style === 'terracotta') return 'url(#sat-roof-terracotta)';
  if (style === 'sandstone') return 'url(#sat-roof-sandstone)';
  if (style === 'cream') return 'url(#sat-roof-cream)';
  return 'url(#sat-roof-slate)';
}

function getCalloutTitle(issue: IssueReport): string {
  const catShort = CATEGORY_META[issue.category].shortLabel;
  if (issue.status === 'Resolved') return `RESOLVED: ${catShort}`;
  if (issue.severity === 'Critical') return `CRITICAL: ${catShort}`;
  if (issue.severity === 'High') return `HIGH: ${catShort}`;
  return `${catShort} HOTSPOT`;
}

export function CampusMap({
  issues,
  selectedIssueId,
  clientId,
  onSelectIssue,
  onInspectIssue,
  onConfirmIssue,
}: CampusMapProps) {
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const [severityFilter, setSeverityFilter] = useState<'All' | Severity>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | Status>('All');

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null
  );
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ distance: number; zoom: number } | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (categoryFilter !== 'All' && issue.category !== categoryFilter) return false;
      if (severityFilter !== 'All' && issue.severity !== severityFilter) return false;
      if (statusFilter !== 'All' && issue.status !== statusFilter) return false;
      return true;
    });
  }, [issues, categoryFilter, severityFilter, statusFilter]);

  const markers = useMemo<PositionedMarker[]>(() => {
    const byLoc = new Map<CampusLocationId, IssueReport[]>();
    for (const issue of filteredIssues) {
      const list = byLoc.get(issue.location) ?? [];
      list.push(issue);
      byLoc.set(issue.location, list);
    }

    const result: PositionedMarker[] = [];
    for (const [locId, locIssues] of byLoc.entries()) {
      const loc = LOCATION_MAP[locId];
      if (!loc) continue;
      const sorted = [...locIssues].sort((a, b) => {
        const rank = (i: IssueReport) =>
          i.status === 'Resolved'
            ? 0
            : i.severity === 'Critical'
              ? 3
              : i.severity === 'High'
                ? 2
                : 1;
        return rank(a) - rank(b) || a.confirmations - b.confirmations;
      });

      sorted.forEach((issue, idx) => {
        const { dx, dy } = getMarkerOffset(idx, sorted.length);
        const isResolved = issue.status === 'Resolved';
        const isTop = idx === sorted.length - 1;
        result.push({
          issue,
          x: loc.pinX + dx,
          y: loc.pinY + dy,
          color: getMapHotspotColor(issue.severity, issue.status, issue.category),
          isResolved,
          isCritical: !isResolved && issue.severity === 'Critical',
          isTopForBuilding: isTop,
          calloutOffset: loc.calloutOffset ?? { dx: 0, dy: -36 },
        });
      });
    }

    return result;
  }, [filteredIssues]);

  const selectedMarker = useMemo(
    () => markers.find((m) => m.issue.id === selectedIssueId) ?? null,
    [markers, selectedIssueId]
  );

  // Focus gently when selected externally from table or rail
  useEffect(() => {
    if (!selectedIssueId) return;
    const match = markers.find((m) => m.issue.id === selectedIssueId);
    if (!match) return;
    const targetZoom = Math.max(zoom, 1.25);
    const cx = DSATM_MAP_VIEWBOX.width / 2;
    const cy = DSATM_MAP_VIEWBOX.height / 2;
    const maxPanX = (DSATM_MAP_VIEWBOX.width * (targetZoom - 1)) / 2;
    const maxPanY = (DSATM_MAP_VIEWBOX.height * (targetZoom - 1)) / 2;
    const nextX = Math.max(-maxPanX, Math.min(maxPanX, (cx - match.x) * targetZoom * 0.55));
    const nextY = Math.max(-maxPanY, Math.min(maxPanY, (cy - match.y) * targetZoom * 0.55));
    setZoom(targetZoom);
    setPan({ x: nextX, y: nextY });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIssueId]);

  const clampPan = (x: number, y: number, z: number) => {
    const maxX = ((z - 1) * DSATM_MAP_VIEWBOX.width) / 2;
    const maxY = ((z - 1) * DSATM_MAP_VIEWBOX.height) / 2;
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  const applyZoom = (nextZoom: number) => {
    const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    setPan((prev) => clampPan(prev.x, prev.y, clamped));
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    onSelectIssue(null);
  };

  const handleResetFilters = () => {
    setCategoryFilter('All');
    setSeverityFilter('All');
    setStatusFilter('All');
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, select, [data-map-pin="true"]')) {
      return;
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRef.current = { distance: Math.max(1, dist), zoom };
      setIsDragging(false);
      dragStartRef.current = null;
      return;
    }

    if (pointersRef.current.size === 1 && (zoom > 1 || e.pointerType === 'mouse')) {
      setIsDragging(true);
      dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (pointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(pointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const nextZoom = pinchStartRef.current.zoom * (dist / pinchStartRef.current.distance);
      applyZoom(nextZoom);
      return;
    }

    if (!isDragging || !dragStartRef.current || !viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const scaleX = DSATM_MAP_VIEWBOX.width / rect.width;
    const scaleY = DSATM_MAP_VIEWBOX.height / rect.height;
    const dx = (e.clientX - dragStartRef.current.x) * scaleX;
    const dy = (e.clientY - dragStartRef.current.y) * scaleY;
    setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (pointersRef.current.size === 0) {
      setIsDragging(false);
      dragStartRef.current = null;
    }
  };

  const handleWheel = (e: WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || zoom > 1) {
      e.preventDefault();
      applyZoom(zoom + (e.deltaY < 0 ? 0.2 : -0.2));
    }
  };

  const hasActiveFilter =
    categoryFilter !== 'All' || severityFilter !== 'All' || statusFilter !== 'All';

  const activeCount = filteredIssues.filter((i) => i.status !== 'Resolved').length;
  const criticalCount = filteredIssues.filter(
    (i) => i.status !== 'Resolved' && i.severity === 'Critical'
  ).length;
  const resolvedCount = filteredIssues.filter((i) => i.status === 'Resolved').length;

  const inverseLabelScale = Math.max(0.75, Math.min(1, 1 / Math.sqrt(zoom)));
  const selectedAlreadyConfirmed = selectedMarker
    ? selectedMarker.issue.confirmedBy.includes(clientId)
    : false;

  // Pick up to 5 highest-impact unresolved callouts so the map looks vibrant like the screenshot without clutter
  const calloutIssueIds = useMemo(() => {
    const active = markers
      .filter((m) => !m.isResolved && m.isTopForBuilding)
      .sort((a, b) => {
        const rank = (s: Severity) => (s === 'Critical' ? 3 : s === 'High' ? 2 : 1);
        return (
          rank(b.issue.severity) - rank(a.issue.severity) ||
          b.issue.confirmations - a.issue.confirmations
        );
      });
    const set = new Set(active.slice(0, 5).map((m) => m.issue.id));
    if (selectedIssueId) set.add(selectedIssueId);
    return set;
  }, [markers, selectedIssueId]);

  return (
    <section
      aria-label="Interactive DSATM Campus Map"
      className="overflow-hidden rounded-xl border border-slate-700/70 bg-[#0D1628] shadow-2xl"
    >
      {/* Dark Vibrant Map Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-700/60 px-4 py-3 sm:px-5 xl:flex-row xl:items-center xl:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h2 className="text-[15px] font-bold tracking-tight text-white">
              DSATM Satellite Campus Map
            </h2>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <p className="text-xs text-slate-400">
              <span className="font-mono font-semibold text-cyan-300">{activeCount}</span> active
              <span className="mx-1.5 text-slate-600">·</span>
              <span className="font-mono font-semibold text-rose-400">{criticalCount}</span> critical
              <span className="mx-1.5 text-slate-600">·</span>
              <span className="font-mono font-semibold text-emerald-400">{resolvedCount}</span> resolved
            </p>
          </div>
        </div>

        {/* Filters & Zoom Controls */}
        <div className="echo-scroll flex flex-nowrap items-center gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
          <select
            aria-label="Filter map by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as CategoryFilter)}
            className="min-h-[34px] rounded-lg border border-slate-700 bg-[#0A1120] px-2.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/50 focus:border-cyan-400 focus:outline-none"
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter map by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value as 'All' | Severity)}
            className="min-h-[34px] rounded-lg border border-slate-700 bg-[#0A1120] px-2.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/50 focus:border-cyan-400 focus:outline-none"
          >
            <option value="All">All Severities</option>
            {SEVERITIES.map((sev) => (
              <option key={sev} value={sev}>
                {sev}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter map by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | Status)}
            className="min-h-[34px] rounded-lg border border-slate-700 bg-[#0A1120] px-2.5 text-xs font-medium text-slate-200 transition hover:border-cyan-500/50 focus:border-cyan-400 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="min-h-[34px] rounded-lg px-2.5 text-xs font-semibold text-cyan-300 transition hover:bg-cyan-500/15"
            >
              Clear
            </button>
          )}

          <div
            className="inline-flex items-center overflow-hidden rounded-lg border border-slate-700 bg-[#0A1120]"
            role="group"
            aria-label="Map zoom controls"
          >
            <button
              type="button"
              onClick={() => applyZoom(zoom - 0.25)}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out"
              className="inline-flex h-[32px] w-8 items-center justify-center text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[44px] border-x border-slate-700 px-1.5 text-center font-mono text-[11px] font-medium tabular-nums text-cyan-200">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => applyZoom(zoom + 0.25)}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in"
              className="inline-flex h-[32px] w-8 items-center justify-center text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              title="Reset map view"
              aria-label="Reset map view"
              className="inline-flex h-[32px] w-8 items-center justify-center border-l border-slate-700 text-cyan-300 transition hover:bg-slate-800 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Satellite-Style Aerial Campus Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className={`relative overflow-hidden bg-[#10241A] select-none ${
          zoom > 1 ? 'touch-none' : 'touch-pan-y'
        } ${
          isDragging ? 'cursor-grabbing' : zoom > 1 ? 'cursor-grab' : 'cursor-default'
        }`}
      >
        <svg
          viewBox={`0 0 ${DSATM_MAP_VIEWBOX.width} ${DSATM_MAP_VIEWBOX.height}`}
          role="img"
          aria-label="DSATM Bengaluru dark satellite campus map matching reference screenshot layout with 11 approved buildings"
          className="block h-auto w-full"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              onSelectIssue(null);
            }
          }}
        >
          <defs>
            {/* Rich satellite foliage terrain base */}
            <linearGradient id="sat-forest-base" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1A3224" />
              <stop offset="45%" stopColor="#152B1E" />
              <stop offset="100%" stopColor="#0E2016" />
            </linearGradient>

            {/* Sunlit sandy-earth campus grounds inside perimeter loop */}
            <linearGradient id="sat-campus-earth" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4A5542" />
              <stop offset="50%" stopColor="#3B4938" />
              <stop offset="100%" stopColor="#2F3D2F" />
            </linearGradient>

            {/* Open athletic/courtyard ground beside C Block */}
            <linearGradient id="sat-east-ground" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8A7B5C" />
              <stop offset="100%" stopColor="#6D634A" />
            </linearGradient>

            {/* Realistic aerial rooftop gradients matching screenshot */}
            <linearGradient id="sat-roof-terracotta" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#C87E5F" />
              <stop offset="100%" stopColor="#9A563C" />
            </linearGradient>

            <linearGradient id="sat-roof-sandstone" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#D7B28E" />
              <stop offset="100%" stopColor="#AC845F" />
            </linearGradient>

            <linearGradient id="sat-roof-cream" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E7DAC6" />
              <stop offset="100%" stopColor="#BFA889" />
            </linearGradient>

            <linearGradient id="sat-roof-slate" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#7C8594" />
              <stop offset="100%" stopColor="#525B6B" />
            </linearGradient>

            {/* Vibrant heatmap radial glows */}
            <radialGradient id="sat-glow-red" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FF3B30" stopOpacity="0.62" />
              <stop offset="42%" stopColor="#EF4444" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="sat-glow-amber" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFB020" stopOpacity="0.58" />
              <stop offset="44%" stopColor="#F59E0B" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="sat-glow-purple" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#C084FC" stopOpacity="0.55" />
              <stop offset="44%" stopColor="#A855F7" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#A855F7" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="sat-glow-emerald" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.4" />
              <stop offset="55%" stopColor="#10B981" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
            </radialGradient>

            {/* Aerial subtle texture */}
            <filter id="sat-grain">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.65"
                numOctaves="2"
                stitchTiles="stitch"
              />
              <feColorMatrix
                type="matrix"
                values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.09 0"
              />
            </filter>

            <filter id="sat-bldg-shadow" x="-15%" y="-15%" width="135%" height="145%">
              <feDropShadow
                dx="3"
                dy="6"
                stdDeviation="4.5"
                floodColor="#060D09"
                floodOpacity="0.55"
              />
            </filter>

            <filter id="sat-card-shadow" x="-20%" y="-25%" width="145%" height="160%">
              <feDropShadow
                dx="0"
                dy="4"
                stdDeviation="5"
                floodColor="#020617"
                floodOpacity="0.65"
              />
            </filter>
          </defs>

          <g
            transform={`translate(${DSATM_MAP_VIEWBOX.width / 2 + pan.x}, ${
              DSATM_MAP_VIEWBOX.height / 2 + pan.y
            }) scale(${zoom}) translate(${-DSATM_MAP_VIEWBOX.width / 2}, ${
              -DSATM_MAP_VIEWBOX.height / 2
            })`}
            style={{
              transition: isDragging ? 'none' : 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            {/* Base dark forest satellite terrain */}
            <rect
              x="0"
              y="0"
              width={DSATM_MAP_VIEWBOX.width}
              height={DSATM_MAP_VIEWBOX.height}
              fill="url(#sat-forest-base)"
              onClick={() => onSelectIssue(null)}
            />

            {/* Main Campus Courtyard Earth Ground inside perimeter road */}
            <path
              d="M 132 72 L 732 82 L 724 446 L 154 446 Z"
              fill="url(#sat-campus-earth)"
              pointerEvents="none"
            />

            {/* Sunlit west outer verge (matching satellite screenshot warmth) */}
            <rect
              x="0"
              y="0"
              width="128"
              height="560"
              fill="#2B2E26"
              fillOpacity="0.55"
              pointerEvents="none"
            />
            {/* Warm sunlit dry ground patch near north-west road edge */}
            <polygon
              points="0,0 132,0 130,115 0,95"
              fill="#6D5E47"
              fillOpacity="0.55"
              pointerEvents="none"
            />

            {/* Subtle earthy open ground next to C Block (as seen in screenshot) */}
            <rect
              x="548"
              y="104"
              width="162"
              height="190"
              rx="6"
              fill="url(#sat-east-ground)"
              fillOpacity="0.55"
              pointerEvents="none"
            />

            {/* Secondary clearing around Boys Hostel 2 (far right) */}
            <rect
              x="798"
              y="256"
              width="162"
              height="156"
              rx="14"
              fill="#4D543D"
              stroke="#687255"
              strokeWidth="1.4"
              strokeOpacity="0.6"
              pointerEvents="none"
            />

            {/* Subtle parking/plaza aprons near central avenue */}
            <g pointerEvents="none" fill="#475569" fillOpacity="0.5">
              <rect x="206" y="256" width="330" height="32" rx="4" />
              <rect x="204" y="318" width="510" height="22" rx="3" />
            </g>

            {/* Satellite subtle canopy layer behind perimeter */}
            <g pointerEvents="none">
              {CAMPUS_TREE_CLUSTERS.map((tree, idx) => {
                const c = getTreeFill(tree.tone);
                return (
                  <g key={idx}>
                    <circle
                      cx={tree.x + 3}
                      cy={tree.y + 4}
                      r={tree.r}
                      fill="#06120B"
                      fillOpacity="0.45"
                    />
                    <circle cx={tree.x} cy={tree.y} r={tree.r} fill={c.base} />
                    <circle
                      cx={tree.x - tree.r * 0.25}
                      cy={tree.y - tree.r * 0.25}
                      r={tree.r * 0.58}
                      fill={c.hi}
                      fillOpacity="0.72"
                    />
                  </g>
                );
              })}
            </g>

            {/* ===== DARK ASPHALT SATELLITE ROADS (matching exact screenshot angles) ===== */}
            <g pointerEvents="none" strokeLinecap="round" strokeLinejoin="round">
              {/* Outer West Main Avenue */}
              <path d="M 116 -10 L 146 570" stroke="#64748B" strokeWidth="36" strokeOpacity="0.65" />
              <path d="M 116 -10 L 146 570" stroke="#334155" strokeWidth="30" />
              <path
                d="M 116 -10 L 146 570"
                stroke="#E2E8F0"
                strokeWidth="1.6"
                strokeDasharray="12 12"
                strokeOpacity="0.45"
              />

              {/* Campus Perimeter Loop Road (Top, East) */}
              <path
                d="M 122 68 L 736 80 L 722 570"
                fill="none"
                stroke="#64748B"
                strokeWidth="26"
                strokeOpacity="0.7"
              />
              <path
                d="M 122 68 L 736 80 L 722 570"
                fill="none"
                stroke="#3A4554"
                strokeWidth="20"
              />
              <path
                d="M 122 68 L 736 80 L 722 570"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="1.2"
                strokeDasharray="9 11"
                strokeOpacity="0.38"
              />

              {/* Central Horizontal Campus Avenue */}
              <path d="M 134 298 L 728 308" stroke="#64748B" strokeWidth="28" strokeOpacity="0.75" />
              <path d="M 134 298 L 728 308" stroke="#2D3748" strokeWidth="22" />
              <path
                d="M 134 298 L 728 308"
                stroke="#E2E8F0"
                strokeWidth="1.3"
                strokeDasharray="8 10"
                strokeOpacity="0.4"
              />

              {/* East connector lane to Boys Hostel 2 */}
              <path d="M 730 318 L 822 326" stroke="#3A4554" strokeWidth="14" />
              <path d="M 730 318 L 822 326" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="6 8" strokeOpacity="0.3" />

              {/* Subtle north-south internal access lanes */}
              <path d="M 196 100 L 200 420" stroke="#475569" strokeWidth="10" strokeOpacity="0.8" />
              <path d="M 556 100 L 562 420" stroke="#475569" strokeWidth="10" strokeOpacity="0.8" />
              <path d="M 198 446 L 720 446" stroke="#3F4A59" strokeWidth="14" strokeOpacity="0.85" />
            </g>

            {/* Satellite foliage/terrain micro-grain overlay */}
            <rect
              x="0"
              y="0"
              width={DSATM_MAP_VIEWBOX.width}
              height={DSATM_MAP_VIEWBOX.height}
              filter="url(#sat-grain)"
              pointerEvents="none"
            />

            {/* ===== EXACTLY THE 11 APPROVED DSATM BUILDINGS ===== */}
            <g filter="url(#sat-bldg-shadow)" pointerEvents="none">
              {DSATM_LOCATIONS.map((loc) => {
                const { rect, wings, roofStyle } = loc;
                const isSelectedBuilding = selectedMarker?.issue.location === loc.id;
                return (
                  <g key={loc.id}>
                    <rect
                      x={rect.x}
                      y={rect.y}
                      width={rect.width}
                      height={rect.height}
                      rx={rect.rx ?? 4}
                      fill={getRoofGradientId(roofStyle)}
                      stroke={isSelectedBuilding ? '#22D3EE' : '#1E293B'}
                      strokeWidth={isSelectedBuilding ? 2.5 : 1.1}
                    />
                    {wings.map((w, i) => (
                      <rect
                        key={i}
                        x={w.x}
                        y={w.y}
                        width={w.width}
                        height={w.height}
                        rx={w.rx ?? 2}
                        fill="#FFFFFF"
                        fillOpacity="0.11"
                        stroke="#0F172A"
                        strokeOpacity="0.28"
                        strokeWidth="0.9"
                      />
                    ))}
                  </g>
                );
              })}
            </g>

            {/* Central Campus Plaque (Exact format from screenshot) */}
            <g pointerEvents="none">
              <rect
                x="266"
                y="291"
                width="334"
                height="24"
                rx="4"
                fill="#0A0F1A"
                fillOpacity="0.94"
                stroke="#475569"
                strokeWidth="0.9"
              />
              <text
                x="433"
                y="306.8"
                textAnchor="middle"
                fill="#F8FAFC"
                fontSize="10.2"
                fontWeight="700"
                letterSpacing="0.1"
              >
                Dayananda Sagar Academy of Technology and Management
              </text>
            </g>

            {/* Vibrant Heatmap Radial Auras (behind labels & pins) */}
            <g pointerEvents="none">
              {markers.map((marker) => {
                if (marker.isResolved) {
                  return (
                    <circle
                      key={`aura-${marker.issue.id}`}
                      cx={marker.x}
                      cy={marker.y}
                      r="38"
                      fill="url(#sat-glow-emerald)"
                    />
                  );
                }
                const auraId =
                  marker.issue.severity === 'Critical'
                    ? 'url(#sat-glow-red)'
                    : marker.issue.category === 'Wi-Fi & Internet' && marker.issue.severity !== 'High'
                      ? 'url(#sat-glow-purple)'
                      : 'url(#sat-glow-amber)';
                const radius = marker.issue.severity === 'Critical' ? 92 : 70;
                return (
                  <circle
                    key={`aura-${marker.issue.id}`}
                    cx={marker.x}
                    cy={marker.y}
                    r={radius}
                    fill={auraId}
                  />
                );
              })}
            </g>

            {/* Crisp Dark Pill Labels for the EXACT 11 Approved Buildings */}
            <g pointerEvents="none" textAnchor="middle">
              {DSATM_LOCATIONS.map((loc) => {
                const labelW = Math.max(54, loc.displayName.length * 6 + 14);
                return (
                  <g
                    key={`lbl-${loc.id}`}
                    transform={`translate(${loc.labelX}, ${loc.labelY}) scale(${inverseLabelScale})`}
                  >
                    <rect
                      x={-labelW / 2}
                      y={-9}
                      width={labelW}
                      height={18}
                      rx={3.5}
                      fill="#0A0F1C"
                      fillOpacity="0.92"
                      stroke="#475569"
                      strokeOpacity="0.7"
                      strokeWidth="0.9"
                    />
                    <text
                      x="0"
                      y="3.5"
                      fill="#F8FAFC"
                      fontSize="9.8"
                      fontWeight="700"
                    >
                      {loc.displayName}
                    </text>
                  </g>
                );
              })}
            </g>

            {/* Vibrant Concentric Radar Pins & Floating Callout Badges */}
            <g>
              {markers.map((marker) => {
                const { issue, x, y, color, isResolved, isCritical, calloutOffset } = marker;
                const isSelected = selectedIssueId === issue.id;
                const Icon = CATEGORY_META[issue.category].icon;
                const showCallout = calloutIssueIds.has(issue.id);
                const calloutTitle = getCalloutTitle(issue);
                const calloutSub = `${issue.confirmations} ${issue.confirmations === 1 ? 'Report' : 'Reports'} · ${issue.location}`;
                const boxW = Math.max(132, Math.max(calloutTitle.length * 6.3, calloutSub.length * 5.6) + 18);

                // Keep callout neatly inside map bounds
                const rawCx = x + calloutOffset.dx;
                const rawCy = y + calloutOffset.dy;
                const clampedCx = Math.max(boxW / 2 + 12, Math.min(DSATM_MAP_VIEWBOX.width - boxW / 2 - 12, rawCx));
                const clampedCy = Math.max(26, Math.min(DSATM_MAP_VIEWBOX.height - 32, rawCy));

                return (
                  <g
                    key={issue.id}
                    data-map-pin="true"
                    transform={`translate(${x}, ${y}) scale(${inverseLabelScale})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${issue.category} at ${issue.location}: ${issue.confirmations} reports, ${isResolved ? 'Resolved' : issue.severity}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectIssue(isSelected ? null : issue);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectIssue(isSelected ? null : issue);
                      }
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    {/* Concentric expanding radar rings (active hotspots) */}
                    {!isResolved && (
                      <>
                        <circle
                          cx="0"
                          cy="0"
                          r="16"
                          fill="none"
                          stroke={color}
                          strokeWidth="2.2"
                          className={isCritical ? 'echo-radar-ring' : undefined}
                          strokeOpacity={isCritical ? undefined : '0.48'}
                        />
                        <circle
                          cx="0"
                          cy="0"
                          r="24"
                          fill="none"
                          stroke={color}
                          strokeWidth="1.4"
                          className={isCritical ? 'echo-radar-ring-delayed' : undefined}
                          strokeOpacity={isCritical ? undefined : '0.28'}
                        />
                      </>
                    )}

                    {/* Selected dashed focus ring */}
                    {isSelected && (
                      <circle
                        cx="0"
                        cy="0"
                        r="21"
                        fill="none"
                        stroke="#22D3EE"
                        strokeWidth="2.5"
                        strokeDasharray="4 2.5"
                      />
                    )}

                    {/* Main hotspot marker disc with crisp icon */}
                    <g className="echo-pin-group">
                      <circle
                        cx="0"
                        cy="0"
                        r="13.5"
                        fill={color}
                        stroke="#FFFFFF"
                        strokeWidth="2.2"
                        filter="url(#sat-card-shadow)"
                      />
                      <g transform="translate(-7, -7)" color="#FFFFFF">
                        <Icon size={14} strokeWidth={2.4} />
                      </g>
                      {/* Compact confirmation count chip on corner */}
                      <circle cx="11" cy="-10" r="8" fill="#0A0F1C" stroke={color} strokeWidth="1.5" />
                      <text
                        x="11"
                        y="-6.8"
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="8.8"
                        fontWeight="700"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {issue.confirmations}
                      </text>
                    </g>

                    {/* Floating Vibrant Callout Banner (like screenshot) */}
                    {showCallout && !selectedMarker && (
                      <g
                        transform={`translate(${clampedCx - x}, ${clampedCy - y})`}
                        filter="url(#sat-card-shadow)"
                      >
                        <rect
                          x={-boxW / 2}
                          y={-17}
                          width={boxW}
                          height={34}
                          rx={5}
                          fill={
                            isResolved
                              ? 'rgba(6, 78, 59, 0.92)'
                              : issue.severity === 'Critical'
                                ? 'rgba(136, 19, 25, 0.92)'
                                : issue.category === 'Wi-Fi & Internet' && issue.severity !== 'High'
                                  ? 'rgba(88, 28, 135, 0.92)'
                                  : 'rgba(120, 53, 15, 0.92)'
                          }
                          stroke={color}
                          strokeWidth="1.3"
                        />
                        <text
                          x="0"
                          y="-2"
                          textAnchor="middle"
                          fill="#FFFFFF"
                          fontSize="8.7"
                          fontWeight="800"
                          letterSpacing="0.25"
                        >
                          {calloutTitle}
                        </text>
                        <text
                          x="0"
                          y="10.5"
                          textAnchor="middle"
                          fill="#E2E8F0"
                          fontSize="8.4"
                          fontWeight="500"
                        >
                          {calloutSub}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>
          </g>

          {/* Subtle North Compass */}
          <g pointerEvents="none" transform="translate(960, 34)">
            <circle cx="0" cy="0" r="15" fill="#0A1120" fillOpacity="0.88" stroke="#475569" strokeWidth="1" />
            <path d="M 0 -9 L 3.4 1 L 0 -1.2 L -3.4 1 Z" fill="#22D3EE" />
            <path d="M 0 9 L 3.4 1 L 0 2.5 L -3.4 1 Z" fill="#64748B" />
            <text x="0" y="-18" textAnchor="middle" fill="#E2E8F0" fontSize="8.5" fontWeight="700">
              N
            </text>
          </g>
        </svg>

        {/* Empty filter notice */}
        {markers.length === 0 && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-4">
            <div className="rounded-xl border border-slate-700 bg-[#0D1628]/95 px-4 py-3 text-center shadow-xl">
              <p className="text-sm font-semibold text-white">No matching hotspots</p>
              <p className="mt-0.5 text-xs text-slate-400">
                {hasActiveFilter
                  ? 'Clear or adjust map filters to view other campus issues.'
                  : 'Submit a new report or load demo data to display live hotspots.'}
              </p>
            </div>
          </div>
        )}

        {/* Interactive Hotspot Popup Card (Dark Glass) */}
        {selectedMarker && (
          <div className="animate-fade-in border-t border-slate-700 bg-[#0B1324]/95 p-4 backdrop-blur sm:absolute sm:bottom-3.5 sm:left-3.5 sm:w-[345px] sm:rounded-xl sm:border sm:border-slate-600/80 sm:shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <span className="font-mono font-semibold text-cyan-300">
                    {selectedMarker.issue.id}
                  </span>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span
                    className={`font-semibold ${
                      selectedMarker.isResolved
                        ? 'text-emerald-400'
                        : SEVERITY_META[selectedMarker.issue.severity].textClass
                    }`}
                  >
                    {selectedMarker.isResolved
                      ? 'Resolved'
                      : `${selectedMarker.issue.severity} Severity`}
                  </span>
                </div>
                <h3 className="mt-1 text-sm font-bold text-white">
                  {selectedMarker.issue.category}
                </h3>
                <p className="text-xs text-slate-400">
                  {selectedMarker.issue.location}
                  {selectedMarker.issue.locationDetail
                    ? ` · ${selectedMarker.issue.locationDetail}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectIssue(null)}
                aria-label="Close hotspot popup"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-200">
              {selectedMarker.issue.description}
            </p>

            {selectedMarker.issue.photo && (
              <div className="mt-2.5 overflow-hidden rounded-lg border border-slate-700 bg-slate-950">
                <img
                  src={selectedMarker.issue.photo.dataUrl}
                  alt={`${selectedMarker.issue.category} photo at ${selectedMarker.issue.location}`}
                  referrerPolicy="no-referrer"
                  className="h-28 w-full object-cover"
                />
              </div>
            )}

            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
              <span className="font-mono font-semibold tabular-nums text-white">
                {selectedMarker.issue.confirmations} affected
              </span>
              <span aria-hidden="true">·</span>
              <span className={`font-medium ${STATUS_META[selectedMarker.issue.status].textClass}`}>
                {selectedMarker.issue.status}
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatRelativeTime(selectedMarker.issue.createdAt)}</span>
              {selectedMarker.issue.isSample && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Demo</span>
                </>
              )}
            </div>

            <div className="mt-3 flex items-center gap-2">
              {!selectedMarker.isResolved && (
                <button
                  type="button"
                  disabled={selectedAlreadyConfirmed}
                  onClick={() => onConfirmIssue(selectedMarker.issue.id)}
                  className={`inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    selectedAlreadyConfirmed
                      ? 'cursor-default border border-cyan-400/35 bg-cyan-500/15 text-cyan-200'
                      : 'bg-cyan-500 text-slate-950 shadow-[0_0_16px_rgba(34,211,238,0.28)] hover:bg-cyan-400'
                  }`}
                >
                  {selectedAlreadyConfirmed ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Confirmed</span>
                    </>
                  ) : (
                    <>
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span>+1 Same Issue</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={() => onInspectIssue(selectedMarker.issue)}
                className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-700"
              >
                <span>Details</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Compact Dark Legend Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/60 bg-[#0A1120] px-4 py-2.5 text-xs text-slate-300 sm:px-5">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.75)]" />
            <span>Critical</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.7)]" />
            <span>High</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.7)]" />
            <span>Medium / Wi-Fi</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]" />
            <span>Resolved</span>
          </span>
        </div>

        <button
          type="button"
          onClick={handleResetView}
          className="inline-flex min-h-[32px] items-center gap-1.5 text-xs font-medium text-cyan-300 transition hover:text-cyan-200"
        >
          <Maximize2 className="h-3.5 w-3.5" />
          <span className="sm:hidden">Pinch or zoom · Reset</span>
          <span className="hidden sm:inline">Drag to pan · Reset view</span>
        </button>
      </div>
    </section>
  );
}
