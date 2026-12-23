import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Database,
  Layers,
  Menu,
  Moon,
  Sun,
  Target,
  Users,
  X,
} from 'lucide-react';
import { DEFAULT_DATASET, STORAGE_KEY, THEME_STORAGE_KEY } from './data/defaultData';
import type { DashboardDataset, NavSection, TimeRangeWeeks } from './types/dashboard';
import {
  aggregateWindow,
  computeKPIs,
  computeTeamSummaries,
  computeUseCases,
  formatCurrency,
  generateWeeklySeries,
  toCsv,
  triggerFileDownload,
  validateDataset,
} from './utils/analytics';
import { KpiStrip } from './components/KpiStrip';
import { WeeklyTrendChart } from './components/WeeklyTrendChart';
import { HoursByTeamChart } from './components/HoursByTeamChart';
import { UseCaseTable } from './components/UseCaseTable';
import { UseCaseQuadrantChart } from './components/UseCaseQuadrantChart';
import { TeamsView } from './components/TeamsView';
import { DataEditorView } from './components/DataEditorView';
import { TargetsModal } from './components/TargetsModal';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'teams', label: 'Teams', icon: Users },
  { id: 'use-cases', label: 'Use Cases', icon: Layers },
  { id: 'data', label: 'Data & Settings', icon: Database },
];

const RANGE_OPTIONS: { value: TimeRangeWeeks; label: string }[] = [
  { value: 4, label: '4w' },
  { value: 12, label: '12w' },
  { value: 26, label: '26w' },
];

function loadInitialDataset(): DashboardDataset {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATASET;
    const { data } = validateDataset(JSON.parse(raw));
    return data ?? DEFAULT_DATASET;
  } catch {
    return DEFAULT_DATASET;
  }
}

function loadInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export default function App() {
  const [dataset, setDataset] = useState<DashboardDataset>(loadInitialDataset);
  const [theme, setTheme] = useState<'light' | 'dark'>(loadInitialTheme);
  const [section, setSection] = useState<NavSection>('overview');
  const [rangeWeeks, setRangeWeeks] = useState<TimeRangeWeeks>(12);
  const [selectedTeamId, setSelectedTeamId] = useState<string>('all');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [targetsModalOpen, setTargetsModalOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
    } catch {
      // ignore storage errors
    }
  }, [dataset]);

  // Ensure selectedTeamId stays valid when teams are edited/deleted
  useEffect(() => {
    if (selectedTeamId !== 'all' && !dataset.teams.some((t) => t.id === selectedTeamId)) {
      setSelectedTeamId('all');
    }
  }, [dataset.teams, selectedTeamId]);

  const weeklySeries = useMemo(
    () => generateWeeklySeries(dataset.teams, dataset.totalWeeks),
    [dataset.teams, dataset.totalWeeks]
  );

  const selectedTeamIds = useMemo(
    () => (selectedTeamId === 'all' ? dataset.teams.map((t) => t.id) : [selectedTeamId]),
    [dataset.teams, selectedTeamId]
  );

  const { kpis } = useMemo(
    () =>
      computeKPIs(
        dataset.teams,
        weeklySeries,
        selectedTeamIds,
        rangeWeeks,
        dataset.totalWeeks,
        dataset.targets
      ),
    [dataset.teams, weeklySeries, selectedTeamIds, rangeWeeks, dataset.totalWeeks, dataset.targets]
  );

  const aggregatedWeekly = useMemo(() => {
    const from = Math.max(0, dataset.totalWeeks - rangeWeeks);
    return aggregateWindow(weeklySeries, selectedTeamIds, from, dataset.totalWeeks);
  }, [weeklySeries, selectedTeamIds, rangeWeeks, dataset.totalWeeks]);

  const teamSummaries = useMemo(
    () =>
      computeTeamSummaries(
        dataset.teams,
        weeklySeries,
        rangeWeeks,
        dataset.totalWeeks,
        dataset.minuteValueUsd,
        dataset.targets
      ),
    [
      dataset.teams,
      weeklySeries,
      rangeWeeks,
      dataset.totalWeeks,
      dataset.minuteValueUsd,
      dataset.targets,
    ]
  );

  const useCaseRows = useMemo(
    () =>
      computeUseCases(
        dataset.useCases,
        rangeWeeks,
        dataset.minuteValueUsd,
        dataset.targets.useCaseRoiRatio
      ),
    [dataset.useCases, rangeWeeks, dataset.minuteValueUsd, dataset.targets.useCaseRoiRatio]
  );

  const teamsBelowCount = useMemo(
    () => teamSummaries.filter((s) => s.breaches.length > 0).length,
    [teamSummaries]
  );

  const useCasesBelowCount = useMemo(
    () => useCaseRows.filter((u) => u.belowRoiTarget).length,
    [useCaseRows]
  );

  const handleExportUseCasesCsv = () => {
    const csv = toCsv(
      ['Use case', 'Tasks', 'Success rate', 'Min saved / task', 'Hours saved', 'CSAT', 'Cost / task (USD)', 'ROI multiple', 'Value rating'],
      useCaseRows.map((u) => [
        u.name,
        u.scaledTasks,
        `${(u.success * 100).toFixed(1)}%`,
        u.minSaved,
        u.hoursSaved.toFixed(1),
        u.csat.toFixed(1),
        u.cost.toFixed(2),
        u.roi.toFixed(1),
        u.rating,
      ])
    );
    triggerFileDownload(`ai-use-cases-${rangeWeeks}w.csv`, csv, 'text/csv;charset=utf-8');
  };

  const handleExportTeamsCsv = () => {
    const csv = toCsv(
      ['Team', 'Seats', 'Adoption rate', 'Tasks', 'Hours saved', 'Success rate', 'CSAT', 'Cost / task (USD)', 'Estimated spend (USD)', 'Estimated value (USD)', 'ROI multiple'],
      teamSummaries.map((s) => [
        s.team.name,
        s.team.headcount,
        `${(s.adoption * 100).toFixed(1)}%`,
        s.totalTasks,
        s.totalHours.toFixed(1),
        `${(s.successRate * 100).toFixed(1)}%`,
        s.csat.toFixed(2),
        s.costPerTask.toFixed(2),
        s.totalCost.toFixed(2),
        s.valueGenerated.toFixed(2),
        s.netRoiRatio.toFixed(1),
      ])
    );
    triggerFileDownload(`ai-teams-${rangeWeeks}w.csv`, csv, 'text/csv;charset=utf-8');
  };

  const currentNavLabel = NAV_ITEMS.find((i) => i.id === section)?.label ?? 'Overview';
  const activeTeamName =
    selectedTeamId === 'all'
      ? 'All teams'
      : dataset.teams.find((t) => t.id === selectedTeamId)?.name ?? 'All teams';

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex">
      {/* Mobile drawer backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-60 shrink-0 bg-[var(--surface)] border-r border-[var(--border)] flex flex-col justify-between transition-transform duration-200 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="h-16 px-5 border-b border-[var(--border)] flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setSection('overview');
                setMobileNavOpen(false);
              }}
              className="font-semibold text-[16px] tracking-tight text-[var(--text)] whitespace-nowrap shrink-0 cursor-pointer"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              AI Effectiveness
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="lg:hidden p-1.5 rounded-md text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Workspace navigation" className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-[var(--border)] text-xs text-[var(--muted)] space-y-1.5">
          <div className="font-medium text-[var(--text-secondary)]">{dataset.sourceLabel}</div>
          <div className="tabular-nums">
            {dataset.teams.length} teams · {dataset.useCases.length} use cases
          </div>
          <div className="tabular-nums">
            Value rate: {formatCurrency(dataset.minuteValueUsd)}/min
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 h-16 bg-[var(--surface)]/95 backdrop-blur border-b border-[var(--border)] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-[var(--muted)] hidden sm:inline whitespace-nowrap">
                Workspace
              </span>
              <span className="text-[var(--muted)] hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold text-[15px] text-[var(--text)] truncate">
                {currentNavLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTargetsModalOpen(true)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-xs font-medium text-[var(--text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              <Target className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Targets</span>
              {teamsBelowCount > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-[var(--warn-soft)] text-[var(--warn)] text-[11px] font-semibold tabular-nums">
                  <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                  {teamsBelowCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={section === 'teams' ? handleExportTeamsCsv : handleExportUseCasesCsv}
              className="h-9 px-3.5 rounded-lg bg-[var(--accent)] text-white text-xs font-medium hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface)]"
            >
              Export CSV
            </button>
          </div>
        </header>

        {/* Main workspace content */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Page heading & filter bar */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-[22px] font-bold tracking-tight text-[var(--text)]">
                {section === 'overview' && 'AI Effectiveness Dashboard'}
                {section === 'teams' && 'Team Adoption & Impact'}
                {section === 'use-cases' && 'Use-Case ROI Analysis'}
                {section === 'data' && 'Data & Assumptions'}
              </h2>
              <p className="text-sm text-[var(--muted)] mt-1">
                {section === 'overview' &&
                  `Adoption, productivity, and quality across ${activeTeamName.toLowerCase()} · Last ${rangeWeeks} weeks`}
                {section === 'teams' &&
                  `Compare seats, adoption growth, task success, and estimated value saved across teams`}
                {section === 'use-cases' &&
                  `Evaluate cost efficiency against effective minutes saved across workflows`}
                {section === 'data' &&
                  `Edit inline metrics or import your own JSON payload to replace the sample data`}
              </p>
            </div>

            {section !== 'data' && (
              <div className="flex flex-wrap items-center gap-3">
                {/* Segmented time range selector */}
                <div
                  role="group"
                  aria-label="Time range"
                  className="inline-flex items-center p-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border)]"
                >
                  {RANGE_OPTIONS.map((opt) => {
                    const active = rangeWeeks === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setRangeWeeks(opt.value)}
                        aria-pressed={active}
                        className={`px-3 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                            : 'text-[var(--muted)] hover:text-[var(--text)]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {/* Team dropdown filter */}
                {section !== 'use-cases' && (
                  <label className="sr-only" htmlFor="team-filter">
                    Filter by team
                  </label>
                )}
                {section !== 'use-cases' && (
                  <select
                    id="team-filter"
                    value={selectedTeamId}
                    onChange={(e) => setSelectedTeamId(e.target.value)}
                    className="h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[13px] font-medium text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
                  >
                    <option value="all">All teams</option>
                    {dataset.teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}
          </div>

          {/* Active view */}
          {section === 'overview' && (
            <div className="space-y-5">
              <KpiStrip kpis={kpis} />

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                <div className="lg:col-span-7 flex flex-col">
                  <WeeklyTrendChart data={aggregatedWeekly} />
                </div>
                <div className="lg:col-span-5 flex flex-col">
                  <HoursByTeamChart
                    summaries={teamSummaries}
                    selectedTeamId={selectedTeamId}
                    onSelectTeam={setSelectedTeamId}
                  />
                </div>
              </div>

              <UseCaseTable
                rows={useCaseRows}
                rangeWeeks={rangeWeeks}
                roiTarget={dataset.targets.useCaseRoiRatio}
                onExportCsv={handleExportUseCasesCsv}
              />
            </div>
          )}

          {section === 'teams' && (
            <TeamsView
              summaries={teamSummaries}
              targets={dataset.targets}
              rangeWeeks={rangeWeeks}
              selectedTeamId={selectedTeamId}
              onSelectTeam={setSelectedTeamId}
              onOpenTargets={() => setTargetsModalOpen(true)}
              onExportTeamsCsv={handleExportTeamsCsv}
            />
          )}

          {section === 'use-cases' && (
            <div className="space-y-5">
              <div className="bg-[var(--surface)] border border-[var(--border)] rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-[var(--text)]">
                    Value rating assumption
                  </div>
                  <div className="text-xs text-[var(--muted)] mt-0.5">
                    ROI = (minutes saved × success rate × value per minute) ÷ cost per task
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0.25}
                    max={3.0}
                    step={0.05}
                    value={dataset.minuteValueUsd}
                    onChange={(e) =>
                      setDataset((prev) => ({
                        ...prev,
                        minuteValueUsd: Number(e.target.value),
                        updatedAt: new Date().toISOString(),
                      }))
                    }
                    aria-label="Value per minute saved in USD"
                    className="w-40 accent-[var(--accent)]"
                  />
                  <span className="font-mono text-xs font-semibold tabular-nums text-[var(--text)] w-20 text-right">
                    {formatCurrency(dataset.minuteValueUsd)}/min
                  </span>
                </div>
              </div>

              <UseCaseQuadrantChart rows={useCaseRows} minuteValueUsd={dataset.minuteValueUsd} />
              <UseCaseTable
                rows={useCaseRows}
                rangeWeeks={rangeWeeks}
                roiTarget={dataset.targets.useCaseRoiRatio}
                title="All use cases"
                onExportCsv={handleExportUseCasesCsv}
              />
            </div>
          )}

          {section === 'data' && (
            <DataEditorView
              dataset={dataset}
              onUpdateDataset={setDataset}
              onResetDefaults={() => setDataset(DEFAULT_DATASET)}
            />
          )}
        </main>

        <footer className="px-4 sm:px-6 py-4 border-t border-[var(--border)] text-xs text-[var(--muted)] flex flex-wrap items-center justify-between gap-2">
          <span>
            {dataset.sourceLabel === 'Sample dataset'
              ? 'Showing illustrative sample data. Replace metrics in Data & Settings.'
              : `Using ${dataset.sourceLabel.toLowerCase()} saved in browser storage.`}
          </span>
          <button
            type="button"
            onClick={() => setSection('data')}
            className="text-[var(--accent)] hover:underline cursor-pointer"
          >
            Edit dataset
          </button>
        </footer>
      </div>

      <TargetsModal
        open={targetsModalOpen}
        targets={dataset.targets}
        teamsBelowCount={teamsBelowCount}
        totalTeamsCount={dataset.teams.length}
        useCasesBelowCount={useCasesBelowCount}
        totalUseCasesCount={dataset.useCases.length}
        onChange={(nextTargets) =>
          setDataset((prev) => ({
            ...prev,
            targets: nextTargets,
            updatedAt: new Date().toISOString(),
          }))
        }
        onClose={() => setTargetsModalOpen(false)}
      />
    </div>
  );
}
