import { useState } from 'react';
import type { WeeklyRow } from '../types/dashboard';
import { formatCompact, formatPercent } from '../utils/analytics';

interface WeeklyTrendChartProps {
  data: WeeklyRow[];
  title?: string;
  subtitle?: string;
}

export function WeeklyTrendChart({
  data,
  title = 'Weekly AI-assisted tasks',
  subtitle = 'Completed tasks and active users over the selected window',
}: WeeklyTrendChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
        <h2 className="text-[15px] font-semibold text-[var(--text)]">{title}</h2>
        <div className="mt-6 py-12 text-center text-sm text-[var(--muted)]">
          No weekly activity data available for the current filter.
        </div>
      </div>
    );
  }

  const width = 620;
  const height = 268;
  const margin = { left: 48, right: 44, top: 18, bottom: 32 };
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;

  const maxTasks = Math.max(10, ...data.map((d) => d.tasks)) * 1.12;
  const maxUsers = Math.max(5, ...data.map((d) => d.users)) * 1.15;

  const xAt = (i: number) =>
    margin.left + (data.length === 1 ? innerW / 2 : (i * innerW) / (data.length - 1));
  const yTasks = (v: number) => margin.top + innerH - (v / maxTasks) * innerH;
  const yUsers = (v: number) => margin.top + innerH - (v / maxUsers) * innerH;

  const tasksPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)} ${yTasks(d.tasks).toFixed(1)}`)
    .join(' ');
  const areaPath =
    `${tasksPath} L${xAt(data.length - 1).toFixed(1)} ${(margin.top + innerH).toFixed(1)} ` +
    `L${xAt(0).toFixed(1)} ${(margin.top + innerH).toFixed(1)} Z`;
  const usersPath = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)} ${yUsers(d.users).toFixed(1)}`)
    .join(' ');

  const xLabelStep = Math.max(1, Math.ceil(data.length / 8));
  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;
  const activeX = hoveredIdx !== null ? xAt(hoveredIdx) : 0;
  const tooltipOnLeft = hoveredIdx !== null && hoveredIdx > data.length * 0.62;

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 flex flex-col">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--text)]">{title}</h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[var(--muted)] shrink-0">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="w-3 h-[2.5px] rounded-full bg-[var(--accent)]" aria-hidden="true" />
            Tasks completed
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="w-3 border-t-2 border-dashed border-[var(--accent-2)]"
              aria-hidden="true"
            />
            Active users
          </span>
        </div>
      </div>

      <div className="relative mt-4 flex-1 min-h-[220px]">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Weekly AI-assisted tasks and active users trend"
          className="w-full h-auto block select-none overflow-visible"
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id="tasksAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0, 1, 2, 3, 4].map((tick) => {
            const yy = margin.top + (innerH * tick) / 4;
            const taskVal = maxTasks * (1 - tick / 4);
            const userVal = maxUsers * (1 - tick / 4);
            return (
              <g key={tick}>
                <line
                  x1={margin.left}
                  x2={width - margin.right}
                  y1={yy}
                  y2={yy}
                  stroke="var(--grid)"
                  strokeWidth="1"
                />
                <text
                  x={margin.left - 8}
                  y={yy + 4}
                  textAnchor="end"
                  fill="var(--muted)"
                  fontSize="11"
                  className="font-mono tabular-nums"
                >
                  {formatCompact(taskVal)}
                </text>
                <text
                  x={width - margin.right + 8}
                  y={yy + 4}
                  textAnchor="start"
                  fill="var(--muted)"
                  fontSize="11"
                  className="font-mono tabular-nums"
                >
                  {formatCompact(userVal)}
                </text>
              </g>
            );
          })}

          {data.map((d, i) => {
            if (i % xLabelStep !== 0 && i !== data.length - 1) return null;
            return (
              <text
                key={d.week}
                x={xAt(i)}
                y={height - 8}
                textAnchor="middle"
                fill="var(--muted)"
                fontSize="11"
                className="font-mono tabular-nums"
              >
                W{d.week + 1}
              </text>
            );
          })}

          <path d={areaPath} fill="url(#tasksAreaGrad)" />
          <path
            d={tasksPath}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.25"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <path
            d={usersPath}
            fill="none"
            stroke="var(--accent-2)"
            strokeWidth="2"
            strokeDasharray="5 4"
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {hoveredIdx !== null && activePoint && (
            <g>
              <line
                x1={activeX}
                x2={activeX}
                y1={margin.top}
                y2={margin.top + innerH}
                stroke="var(--border)"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <circle
                cx={activeX}
                cy={yTasks(activePoint.tasks)}
                r="4.5"
                fill="var(--surface)"
                stroke="var(--accent)"
                strokeWidth="2.25"
              />
              <circle
                cx={activeX}
                cy={yUsers(activePoint.users)}
                r="4"
                fill="var(--surface)"
                stroke="var(--accent-2)"
                strokeWidth="2"
              />
            </g>
          )}

          {data.map((d, i) => {
            const sliceW = data.length === 1 ? innerW : innerW / (data.length - 1);
            const rectX = i === 0 ? margin.left : xAt(i) - sliceW / 2;
            const rectW =
              data.length === 1
                ? innerW
                : i === 0 || i === data.length - 1
                  ? sliceW / 2
                  : sliceW;
            return (
              <rect
                key={`hit-${d.week}`}
                x={rectX}
                y={margin.top}
                width={Math.max(8, rectW)}
                height={innerH}
                fill="transparent"
                className="cursor-crosshair"
                onMouseEnter={() => setHoveredIdx(i)}
                onFocus={() => setHoveredIdx(i)}
                tabIndex={0}
                aria-label={`Week ${d.week + 1}: ${d.tasks.toLocaleString()} tasks, ${d.users} active users`}
              />
            );
          })}
        </svg>

        {activePoint && hoveredIdx !== null && (
          <div
            className="pointer-events-none absolute top-3 z-10 w-44 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs shadow-sm"
            style={{
              left: tooltipOnLeft ? undefined : `${Math.min(72, (activeX / width) * 100 + 2)}%`,
              right: tooltipOnLeft ? `${Math.max(6, 100 - (activeX / width) * 100 + 2)}%` : undefined,
            }}
          >
            <div className="font-semibold text-[var(--text)] mb-1.5">
              Week {activePoint.week + 1}
            </div>
            <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)]">
              <span>Tasks</span>
              <span className="font-mono font-medium tabular-nums text-[var(--text)]">
                {activePoint.tasks.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)] mt-0.5">
              <span>Active users</span>
              <span className="font-mono font-medium tabular-nums text-[var(--text)]">
                {activePoint.users.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)] mt-0.5">
              <span>Success rate</span>
              <span className="font-mono font-medium tabular-nums text-[var(--text)]">
                {formatPercent(activePoint.success)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)] mt-0.5">
              <span>Hours saved</span>
              <span className="font-mono font-medium tabular-nums text-[var(--text)]">
                {activePoint.hours.toFixed(0)}h
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
