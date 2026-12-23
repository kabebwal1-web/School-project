import { useState } from 'react';
import type { UseCaseComputed } from '../types/dashboard';
import { formatCurrency, formatPercent } from '../utils/analytics';

interface UseCaseQuadrantChartProps {
  rows: UseCaseComputed[];
  minuteValueUsd: number;
}

export function UseCaseQuadrantChart({ rows, minuteValueUsd }: UseCaseQuadrantChartProps) {
  const [activeId, setActiveId] = useState<string | null>(null);

  if (rows.length === 0) return null;

  const width = 680;
  const height = 290;
  const margin = { left: 54, right: 24, top: 20, bottom: 40 };
  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;

  const maxCost = Math.max(1.2, ...rows.map((r) => r.cost)) * 1.15;
  const maxEffMin = Math.max(15, ...rows.map((r) => r.minSaved * r.success)) * 1.2;
  const maxTasks = Math.max(1, ...rows.map((r) => r.scaledTasks));

  const xAt = (cost: number) => margin.left + (cost / maxCost) * innerW;
  const yAt = (effMin: number) => margin.top + innerH - (effMin / maxEffMin) * innerH;

  const avgCost = rows.reduce((s, r) => s + r.cost, 0) / rows.length;
  const avgEff = rows.reduce((s, r) => s + r.minSaved * r.success, 0) / rows.length;

  const active = rows.find((r) => r.id === activeId) ?? null;

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--text)]">
            Cost vs. effective time saved
          </h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Bubble size reflects task volume · Dashed lines mark portfolio averages (value assumption:{' '}
            {formatCurrency(minuteValueUsd)}/min)
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[var(--muted)] shrink-0">
          <span className="text-[var(--good)] font-medium">High ROI (&gt;15x)</span>
          <span className="text-[var(--warn)] font-medium">Medium (8–15x)</span>
          <span className="text-[var(--bad)] font-medium">Low (&le;8x)</span>
        </div>
      </div>

      <div className="relative mt-4">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Scatter chart comparing use case cost per task and effective minutes saved"
          className="w-full h-auto block select-none"
          onMouseLeave={() => setActiveId(null)}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const yy = margin.top + innerH * (1 - t);
            const xx = margin.left + innerW * t;
            return (
              <g key={t}>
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
                  {(maxEffMin * t).toFixed(0)}m
                </text>
                <text
                  x={xx}
                  y={height - 20}
                  textAnchor="middle"
                  fill="var(--muted)"
                  fontSize="11"
                  className="font-mono tabular-nums"
                >
                  ${(maxCost * t).toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Average reference lines */}
          <line
            x1={xAt(avgCost)}
            x2={xAt(avgCost)}
            y1={margin.top}
            y2={margin.top + innerH}
            stroke="var(--border)"
            strokeWidth="1.25"
            strokeDasharray="4 4"
          />
          <line
            x1={margin.left}
            x2={width - margin.right}
            y1={yAt(avgEff)}
            y2={yAt(avgEff)}
            stroke="var(--border)"
            strokeWidth="1.25"
            strokeDasharray="4 4"
          />

          <text
            x={margin.left + innerW / 2}
            y={height - 3}
            textAnchor="middle"
            fill="var(--muted)"
            fontSize="11"
          >
            Cost per task (USD)
          </text>
          <text
            x={14}
            y={margin.top + innerH / 2}
            textAnchor="middle"
            fill="var(--muted)"
            fontSize="11"
            transform={`rotate(-90 14 ${margin.top + innerH / 2})`}
          >
            Effective min saved
          </text>

          {rows.map((r) => {
            const cx = xAt(r.cost);
            const cy = yAt(r.minSaved * r.success);
            const radius = 8 + Math.sqrt(r.scaledTasks / maxTasks) * 14;
            const color =
              r.rating === 'High'
                ? 'var(--good)'
                : r.rating === 'Medium'
                  ? 'var(--warn)'
                  : 'var(--bad)';
            const isHovered = activeId === r.id;

            return (
              <g
                key={r.id}
                className="cursor-pointer"
                onMouseEnter={() => setActiveId(r.id)}
                onFocus={() => setActiveId(r.id)}
                tabIndex={0}
              >
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill={color}
                  fillOpacity={isHovered ? 0.36 : 0.2}
                  stroke={color}
                  strokeWidth={isHovered ? 2.5 : 1.75}
                />
                <text
                  x={cx}
                  y={cy - radius - 5}
                  textAnchor="middle"
                  fill="var(--text)"
                  fontSize="11"
                  fontWeight={isHovered ? 600 : 500}
                >
                  {r.name.length > 20 ? `${r.name.slice(0, 18)}…` : r.name}
                </text>
              </g>
            );
          })}
        </svg>

        {active && (
          <div className="mt-3 pt-3 border-t border-[var(--grid)] flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="font-semibold text-[var(--text)]">{active.name}</div>
            <div className="flex flex-wrap items-center gap-4 text-[var(--text-secondary)] font-mono tabular-nums">
              <span>{active.scaledTasks.toLocaleString()} tasks</span>
              <span>{formatPercent(active.success)} success</span>
              <span>{(active.minSaved * active.success).toFixed(1)} eff. min saved</span>
              <span>{formatCurrency(active.cost)} / task</span>
              <span className="font-semibold text-[var(--text)]">
                {active.rating} ({active.roi.toFixed(1)}x)
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
