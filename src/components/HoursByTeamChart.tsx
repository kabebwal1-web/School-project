import { AlertTriangle } from 'lucide-react';
import type { TeamSummary } from '../types/dashboard';
import { formatCompact, formatPercent } from '../utils/analytics';

interface HoursByTeamChartProps {
  summaries: TeamSummary[];
  selectedTeamId: string;
  onSelectTeam: (teamId: string) => void;
}

export function HoursByTeamChart({
  summaries,
  selectedTeamId,
  onSelectTeam,
}: HoursByTeamChartProps) {
  const maxHours = Math.max(1, ...summaries.map((s) => s.totalHours));

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--text)]">Hours saved by team</h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Click a team row to filter dashboard metrics
          </p>
        </div>
        {selectedTeamId !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectTeam('all')}
            className="text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            Show all
          </button>
        )}
      </div>

      {summaries.length === 0 ? (
        <div className="py-12 text-center text-sm text-[var(--muted)]">
          No teams configured yet.
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-2">
          {summaries.map((s) => {
            const isSelected = selectedTeamId === s.team.id;
            const isDimmed = selectedTeamId !== 'all' && !isSelected;
            const pct = Math.max(2, (s.totalHours / maxHours) * 100);
            const hasBreach = s.breaches.length > 0;
            const breachTooltip = hasBreach
              ? s.breaches.map((b) => `${b.label}: ${b.actual} (target ${b.target})`).join(' · ')
              : undefined;

            return (
              <button
                key={s.team.id}
                type="button"
                onClick={() => onSelectTeam(isSelected ? 'all' : s.team.id)}
                title={breachTooltip}
                className={`group w-full text-left rounded-lg px-2.5 py-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  isSelected
                    ? 'bg-[var(--accent-soft)]'
                    : 'hover:bg-[var(--surface-subtle)]'
                } ${isDimmed ? 'opacity-45 hover:opacity-80' : 'opacity-100'}`}
                aria-pressed={isSelected}
              >
                <div className="flex items-center justify-between gap-2 text-[13px] mb-1.5">
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="font-medium text-[var(--text)] truncate">
                      {s.team.name}
                    </span>
                    <span className="text-xs font-normal text-[var(--muted)] tabular-nums shrink-0">
                      {formatPercent(s.adoption, 0)} adopt
                    </span>
                    {hasBreach && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--warn-soft)] text-[var(--warn)] text-[11px] font-semibold shrink-0 whitespace-nowrap">
                        <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                        {s.breaches.length} below target
                      </span>
                    )}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[var(--text)] tabular-nums shrink-0">
                    {formatCompact(s.totalHours)}h
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-sm bg-[var(--grid)] overflow-hidden">
                  <div
                    className={`h-full rounded-sm origin-left transition-transform duration-200 ${
                      hasBreach
                        ? 'bg-[var(--warn)]'
                        : isSelected
                          ? 'bg-[var(--accent)]'
                          : 'bg-[var(--accent)]/85 group-hover:bg-[var(--accent)]'
                    }`}
                    style={{ width: `${pct.toFixed(1)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
