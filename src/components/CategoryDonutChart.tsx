import { BarChart3 } from 'lucide-react';
import { CATEGORIES, type Category, type IssueReport } from '../types/echo';
import { CATEGORY_META } from './categoryMeta';

interface CategoryDonutChartProps {
  issues: IssueReport[];
  onSelectCategory?: (category: Category) => void;
}

export function CategoryDonutChart({
  issues,
  onSelectCategory,
}: CategoryDonutChartProps) {
  const total = issues.length;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const slices = CATEGORIES.map((category) => ({
    category,
    count: issues.filter((i) => i.category === category).length,
    color: CATEGORY_META[category].hex,
  }))
    .filter((s) => s.count > 0)
    .sort((a, b) => b.count - a.count);

  let offset = 0;
  const renderedSlices = slices.map((slice) => {
    const fraction = total > 0 ? slice.count / total : 0;
    const len = fraction * circumference;
    const item = {
      ...slice,
      pct: total > 0 ? Math.round(fraction * 100) : 0,
      dashArray: `${Math.max(0, len - (slices.length > 1 ? 2 : 0))} ${circumference}`,
      dashOffset: -offset,
    };
    offset += len;
    return item;
  });

  return (
    <section className="flex h-full flex-col rounded-2xl border border-[#243252] bg-[#131C33] p-5 shadow-lg">
      <div className="flex items-center gap-2">
        <BarChart3 className="h-4 w-4 text-violet-400" />
        <h2 className="text-[15px] font-bold text-white">Issue Categories</h2>
      </div>

      {total === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
          <div className="flex h-28 w-28 items-center justify-center rounded-full border-[12px] border-[#1F2C4A] text-xs text-slate-400">
            0 Issues
          </div>
        </div>
      ) : (
        <div className="mt-5 flex flex-1 flex-col items-center justify-center gap-5 sm:flex-row xl:flex-col 2xl:flex-row">
          <div className="relative h-40 w-40 shrink-0">
            <svg
              viewBox="0 0 150 150"
              className="h-full w-full -rotate-90"
              role="img"
              aria-label="Issue categories donut chart"
            >
              <circle
                cx="75"
                cy="75"
                r={radius}
                fill="none"
                stroke="#1F2C4A"
                strokeWidth="16"
              />
              {renderedSlices.map((slice) => (
                <circle
                  key={slice.category}
                  cx="75"
                  cy="75"
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth="16"
                  strokeDasharray={slice.dashArray}
                  strokeDashoffset={slice.dashOffset}
                  onClick={() => onSelectCategory?.(slice.category)}
                  style={{ cursor: onSelectCategory ? 'pointer' : 'default' }}
                >
                  <title>
                    {slice.category}: {slice.count} ({slice.pct}%)
                  </title>
                </circle>
              ))}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono text-2xl font-bold tabular-nums text-white">
                {total}
              </span>
              <span className="text-[11px] text-slate-400">Total</span>
            </div>
          </div>

          <ul className="w-full space-y-2">
            {renderedSlices.map((slice) => (
              <li
                key={slice.category}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="flex min-w-0 items-center gap-2 text-slate-200">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: slice.color }}
                  />
                  <span className="truncate">{slice.category}</span>
                </span>
                <span className="font-mono font-semibold tabular-nums text-slate-300">
                  {slice.pct}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
