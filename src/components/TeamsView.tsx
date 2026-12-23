import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2 } from 'lucide-react';
import type { KpiTargets, TeamSummary } from '../types/dashboard';
import { formatCompact, formatCurrency, formatPercent } from '../utils/analytics';
import { WeeklyTrendChart } from './WeeklyTrendChart';

type TeamSortKey =
  | 'name'
  | 'headcount'
  | 'adoption'
  | 'totalTasks'
  | 'totalHours'
  | 'successRate'
  | 'csat'
  | 'costPerTask'
  | 'netRoiRatio'
  | 'breaches';

interface TeamsViewProps {
  summaries: TeamSummary[];
  targets: KpiTargets;
  rangeWeeks: number;
  selectedTeamId: string;
  onSelectTeam: (teamId: string) => void;
  onOpenTargets: () => void;
  onExportTeamsCsv: () => void;
}

const COLUMNS: { key: TeamSortKey; label: string; numeric?: boolean }[] = [
  { key: 'name', label: 'Team' },
  { key: 'headcount', label: 'Seats', numeric: true },
  { key: 'adoption', label: 'Adoption', numeric: true },
  { key: 'totalTasks', label: 'Tasks', numeric: true },
  { key: 'totalHours', label: 'Hours saved', numeric: true },
  { key: 'successRate', label: 'Success', numeric: true },
  { key: 'csat', label: 'CSAT', numeric: true },
  { key: 'costPerTask', label: 'Cost / task', numeric: true },
  { key: 'netRoiRatio', label: 'Est. ROI', numeric: true },
  { key: 'breaches', label: 'Target status', numeric: true },
];

export function TeamsView({
  summaries,
  targets,
  rangeWeeks,
  selectedTeamId,
  onSelectTeam,
  onOpenTargets,
  onExportTeamsCsv,
}: TeamsViewProps) {
  const [sortKey, setSortKey] = useState<TeamSortKey>('totalHours');
  const [sortDir, setSortDir] = useState<1 | -1>(-1);
  const [onlyBreaches, setOnlyBreaches] = useState(false);

  const belowTargetCount = useMemo(
    () => summaries.filter((s) => s.breaches.length > 0).length,
    [summaries]
  );

  const handleSort = (key: TeamSortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === -1 ? 1 : -1));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 1 : -1);
    }
  };

  const sorted = useMemo(() => {
    const filtered = onlyBreaches ? summaries.filter((s) => s.breaches.length > 0) : summaries;
    return [...filtered].sort((a, b) => {
      if (sortKey === 'name') {
        return a.team.name.localeCompare(b.team.name) * sortDir;
      }
      if (sortKey === 'headcount') {
        return (a.team.headcount - b.team.headcount) * sortDir;
      }
      if (sortKey === 'breaches') {
        return (a.breaches.length - b.breaches.length) * sortDir;
      }
      return (a[sortKey] - b[sortKey]) * sortDir;
    });
  }, [summaries, sortKey, sortDir, onlyBreaches]);

  const focusedSummary = useMemo(() => {
    if (selectedTeamId !== 'all') {
      return summaries.find((s) => s.team.id === selectedTeamId) ?? sorted[0] ?? summaries[0];
    }
    return sorted[0] ?? summaries[0];
  }, [selectedTeamId, summaries, sorted]);

  const isBreached = (s: TeamSummary, metric: 'adoption' | 'success' | 'csat' | 'cost' | 'roi') =>
    s.breaches.some((b) => b.metric === metric);

  return (
    <div className="space-y-5">
      {/* Alert summary banner */}
      {belowTargetCount > 0 && (
        <div className="bg-[var(--warn-soft)] border border-[var(--warn)]/35 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[13px] font-medium text-[var(--warn)]">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {belowTargetCount} of {summaries.length}{' '}
              {summaries.length === 1 ? 'team is' : 'teams are'} below one or more target thresholds.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setOnlyBreaches((v) => !v)}
              className="h-8 px-3 rounded-lg border border-[var(--warn)]/40 bg-[var(--surface)] text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer whitespace-nowrap"
            >
              {onlyBreaches ? 'Show all teams' : 'Show below target'}
            </button>
            <button
              type="button"
              onClick={onOpenTargets}
              className="h-8 px-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer whitespace-nowrap"
            >
              Edit targets
            </button>
          </div>
        </div>
      )}

      <section className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text)]">Team comparison</h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Targets: Adoption &ge; {formatPercent(targets.adoptionRate, 0)} · Success &ge;{' '}
              {formatPercent(targets.taskSuccessRate, 0)} · CSAT &ge; {targets.csat.toFixed(1)} ·
              Cost &le; {formatCurrency(targets.costPerTask)} · ROI &ge; {targets.roiRatio}x
            </p>
          </div>
          <button
            type="button"
            onClick={onExportTeamsCsv}
            className="h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-xs font-medium text-[var(--text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="bg-[var(--surface-subtle)]/60 border-b border-[var(--border)]">
                {COLUMNS.map((col) => {
                  const isActive = sortKey === col.key;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      className={`px-3.5 py-2.5 font-medium text-[var(--muted)] whitespace-nowrap ${
                        col.numeric ? 'text-right' : 'text-left'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className={`inline-flex items-center gap-1 hover:text-[var(--text)] transition-colors cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                          col.numeric ? 'flex-row-reverse' : ''
                        } ${isActive ? 'text-[var(--text)] font-semibold' : ''}`}
                      >
                        <span>{col.label}</span>
                        {isActive ? (
                          sortDir === 1 ? (
                            <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )
                        ) : (
                          <ArrowUpDown className="w-3 h-3 opacity-45" aria-hidden="true" />
                        )}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {sorted.length === 0 ? (
                <tr>
                  <td colSpan={COLUMNS.length} className="px-5 py-10 text-center text-sm text-[var(--muted)]">
                    All teams meet the current target thresholds.
                  </td>
                </tr>
              ) : (
                sorted.map((s) => {
                  const isFocused = focusedSummary?.team.id === s.team.id;
                  const hasBreach = s.breaches.length > 0;
                  const breachAdopt = isBreached(s, 'adoption');
                  const breachSuccess = isBreached(s, 'success');
                  const breachCsat = isBreached(s, 'csat');
                  const breachCost = isBreached(s, 'cost');
                  const breachRoi = isBreached(s, 'roi');

                  return (
                    <tr
                      key={s.team.id}
                      onClick={() => onSelectTeam(s.team.id)}
                      className={`h-11 border-b border-[var(--border)] last:border-b-0 transition-colors cursor-pointer ${
                        isFocused
                          ? 'bg-[var(--accent-soft)]/70'
                          : 'hover:bg-[var(--surface-subtle)]/60'
                      }`}
                    >
                      <td className="px-3.5 py-2.5 font-medium text-[var(--text)] whitespace-nowrap">
                        {s.team.name}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                        {s.team.headcount}
                      </td>
                      <td
                        className={`px-3.5 py-2.5 text-right font-mono tabular-nums ${
                          breachAdopt ? 'text-[var(--bad)] font-semibold' : 'text-[var(--text)]'
                        }`}
                        title={breachAdopt ? `Target ≥ ${formatPercent(targets.adoptionRate, 0)}` : undefined}
                      >
                        <div className="inline-flex items-center justify-end gap-2">
                          <span className="w-10 h-1.5 rounded-full bg-[var(--grid)] overflow-hidden hidden sm:inline-block">
                            <span
                              className={`block h-full ${breachAdopt ? 'bg-[var(--bad)]' : 'bg-[var(--accent)]'}`}
                              style={{ width: `${Math.min(100, s.adoption * 100).toFixed(0)}%` }}
                            />
                          </span>
                          <span>{formatPercent(s.adoption)}</span>
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                        {s.totalTasks.toLocaleString()}
                      </td>
                      <td className="px-3.5 py-2.5 text-right font-mono tabular-nums font-medium text-[var(--text)]">
                        {formatCompact(s.totalHours)}h
                      </td>
                      <td
                        className={`px-3.5 py-2.5 text-right font-mono tabular-nums ${
                          breachSuccess ? 'text-[var(--bad)] font-semibold' : 'text-[var(--text-secondary)]'
                        }`}
                        title={breachSuccess ? `Target ≥ ${formatPercent(targets.taskSuccessRate, 0)}` : undefined}
                      >
                        {formatPercent(s.successRate)}
                      </td>
                      <td
                        className={`px-3.5 py-2.5 text-right font-mono tabular-nums ${
                          breachCsat ? 'text-[var(--bad)] font-semibold' : 'text-[var(--text-secondary)]'
                        }`}
                        title={breachCsat ? `Target ≥ ${targets.csat.toFixed(1)}` : undefined}
                      >
                        {s.csat.toFixed(2)}
                      </td>
                      <td
                        className={`px-3.5 py-2.5 text-right font-mono tabular-nums ${
                          breachCost ? 'text-[var(--bad)] font-semibold' : 'text-[var(--text-secondary)]'
                        }`}
                        title={breachCost ? `Target ≤ ${formatCurrency(targets.costPerTask)}` : undefined}
                      >
                        {formatCurrency(s.costPerTask)}
                      </td>
                      <td
                        className={`px-3.5 py-2.5 text-right font-mono tabular-nums font-semibold ${
                          breachRoi ? 'text-[var(--bad)]' : 'text-[var(--good)]'
                        }`}
                        title={breachRoi ? `Target ≥ ${targets.roiRatio}x` : undefined}
                      >
                        {s.netRoiRatio.toFixed(0)}x
                      </td>
                      <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                        {hasBreach ? (
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--warn-soft)] text-[var(--warn)] text-xs font-semibold"
                            title={s.breaches
                              .map((b) => `${b.label}: ${b.actual} (target ${b.target})`)
                              .join(' · ')}
                          >
                            <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                            {s.breaches.length} below
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--good)]">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            On target
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {focusedSummary && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          <div className="lg:col-span-2">
            <WeeklyTrendChart
              data={focusedSummary.weeklySeries}
              title={`${focusedSummary.team.name} — weekly trend`}
              subtitle={`Active users vs. completed tasks over the last ${rangeWeeks} weeks`}
            />
          </div>
          <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-semibold text-[var(--text)]">
                    {focusedSummary.team.name} summary
                  </h3>
                  <p className="text-xs text-[var(--muted)] mt-0.5">
                    Last {rangeWeeks} weeks · {focusedSummary.team.headcount} licensed seats
                  </p>
                </div>
                {focusedSummary.breaches.length > 0 ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--warn-soft)] text-[var(--warn)] text-[11px] font-semibold shrink-0">
                    <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    Below target
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--good)] shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    On target
                  </span>
                )}
              </div>

              {focusedSummary.breaches.length > 0 && (
                <div className="mt-4 p-3 rounded-lg border border-[var(--warn)]/30 bg-[var(--warn-soft)] space-y-1.5">
                  <div className="text-[11px] font-semibold text-[var(--warn)]">
                    Missed target thresholds
                  </div>
                  {focusedSummary.breaches.map((b) => (
                    <div
                      key={b.metric}
                      className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums"
                    >
                      <span className="font-sans text-[var(--text)]">{b.label}</span>
                      <span>
                        <span className="text-[var(--bad)] font-semibold">{b.actual}</span>
                        <span className="text-[var(--muted)]"> vs {b.target}</span>
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <dl className="mt-4 divide-y divide-[var(--grid)] text-[13px]">
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[var(--muted)]">Active users (avg/wk)</dt>
                  <dd className="font-mono font-medium tabular-nums text-[var(--text)]">
                    {Math.round(focusedSummary.avgUsers)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[var(--muted)]">Minutes saved / task</dt>
                  <dd className="font-mono font-medium tabular-nums text-[var(--text)]">
                    {focusedSummary.team.minSaved} min
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[var(--muted)]">Estimated spend</dt>
                  <dd className="font-mono font-medium tabular-nums text-[var(--text)]">
                    {formatCurrency(focusedSummary.totalCost, 0)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[var(--muted)]">Estimated value saved</dt>
                  <dd className="font-mono font-medium tabular-nums text-[var(--good)]">
                    {formatCurrency(focusedSummary.valueGenerated, 0)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-3">
                  <dt className="text-[var(--muted)]">Weekly adoption growth</dt>
                  <dd className="font-mono font-medium tabular-nums text-[var(--text)]">
                    +{(focusedSummary.team.growth * 100).toFixed(2)}% / wk
                  </dd>
                </div>
              </dl>
            </div>
            <button
              type="button"
              onClick={() => onSelectTeam('all')}
              className="mt-4 w-full h-9 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
            >
              Clear team filter
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
