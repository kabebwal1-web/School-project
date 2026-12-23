import { DEFAULT_TARGETS } from '../data/defaultData';
import type {
  DashboardDataset,
  KpiTargets,
  KPIValue,
  TeamBreach,
  TeamConfig,
  TeamSummary,
  TimeRangeWeeks,
  UseCaseComputed,
  UseCaseItem,
  ValueRating,
  WeeklyRow,
} from '../types/dashboard';

/** Deterministic pseudo-random generator preserving sample stability. */
function createRng(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
}

export function generateWeeklySeries(
  teams: TeamConfig[],
  totalWeeks: number
): Record<string, WeeklyRow[]> {
  const weekly: Record<string, WeeklyRow[]> = {};
  teams.forEach((team, idx) => {
    const r = createRng(idx * 97 + 13);
    weekly[team.id] = Array.from({ length: totalWeeks }, (_, w) => {
      const adoption = Math.min(0.95, team.adopt + team.growth * w) * (0.96 + r() * 0.08);
      const users = Math.max(0, Math.round(team.headcount * adoption));
      const tasks = Math.max(0, Math.round(users * (7 + r() * 3 + w * 0.08)));
      const success = Math.min(0.98, Math.max(0.1, team.success + w * 0.0012 + (r() - 0.5) * 0.03));
      return {
        week: w,
        users,
        tasks,
        success,
        hours: (tasks * success * team.minSaved) / 60,
        cost: (tasks * team.cost) / 10,
        csat: Math.min(5, Math.max(1, team.csat + (r() - 0.5) * 0.2)),
      };
    });
  });
  return weekly;
}

export function sumBy<T>(items: T[], selector: (item: T) => number): number {
  return items.reduce((acc, item) => acc + selector(item), 0);
}

export function formatCompact(value: number): string {
  if (!Number.isFinite(value)) return '0';
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1000) {
    return `${(value / 1000).toFixed(Math.abs(value) >= 10000 ? 0 : 1)}k`;
  }
  return Math.round(value).toLocaleString();
}

export function formatPercent(ratio: number, decimals = 1): string {
  if (!Number.isFinite(ratio)) return '0.0%';
  return `${(ratio * 100).toFixed(decimals)}%`;
}

export function formatCurrency(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) return '$0.00';
  return `$${value.toLocaleString(undefined, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function aggregateWindow(
  weekly: Record<string, WeeklyRow[]>,
  teamIds: string[],
  from: number,
  to: number
): WeeklyRow[] {
  const out: WeeklyRow[] = [];
  for (let w = from; w < to; w++) {
    const rows = teamIds.map((id) => weekly[id]?.[w]).filter((r): r is WeeklyRow => Boolean(r));
    if (rows.length === 0) continue;
    const tasks = sumBy(rows, (r) => r.tasks);
    out.push({
      week: w,
      users: sumBy(rows, (r) => r.users),
      tasks,
      success: tasks > 0 ? sumBy(rows, (r) => r.success * r.tasks) / tasks : 0,
      hours: sumBy(rows, (r) => r.hours),
      cost: sumBy(rows, (r) => r.cost),
      csat: tasks > 0 ? sumBy(rows, (r) => r.csat * r.tasks) / tasks : 0,
    });
  }
  return out;
}

export function computeKPIs(
  teams: TeamConfig[],
  weekly: Record<string, WeeklyRow[]>,
  selectedTeamIds: string[],
  rangeWeeks: TimeRangeWeeks,
  totalWeeks: number,
  targets: KpiTargets
): { kpis: KPIValue[]; totals: { tasks: number; cost: number; hours: number; users: number } } {
  const activeTeams = teams.filter((t) => selectedTeamIds.includes(t.id));
  const curFrom = Math.max(0, totalWeeks - rangeWeeks);
  const prevFrom = Math.max(0, totalWeeks - rangeWeeks * 2);
  const cur = aggregateWindow(weekly, selectedTeamIds, curFrom, totalWeeks);
  const prev = aggregateWindow(weekly, selectedTeamIds, prevFrom, curFrom);

  const headcount = sumBy(activeTeams, (t) => t.headcount);

  const summarize = (rows: WeeklyRow[]) => {
    const tasks = sumBy(rows, (r) => r.tasks);
    const hours = sumBy(rows, (r) => r.hours);
    const cost = sumBy(rows, (r) => r.cost);
    const avgUsers = rows.length > 0 ? sumBy(rows, (r) => r.users) / rows.length : 0;
    return {
      adoption: headcount > 0 ? avgUsers / headcount : 0,
      avgUsers,
      tasks,
      hours,
      cost,
      success: tasks > 0 ? sumBy(rows, (r) => r.success * r.tasks) / tasks : 0,
      csat: tasks > 0 ? sumBy(rows, (r) => r.csat * r.tasks) / tasks : 0,
      cpt: tasks > 0 ? cost / tasks : 0,
    };
  };

  const c = summarize(cur);
  const p = prev.length > 0 ? summarize(prev) : null;

  const kpis: KPIValue[] = [
    {
      id: 'adoption',
      label: 'Adoption rate',
      value: formatPercent(c.adoption),
      delta: p ? (c.adoption - p.adoption) * 100 : null,
      unit: ' pts',
      decimals: 1,
      higherIsBetter: true,
      helper: `${Math.round(c.avgUsers)} of ${headcount} seats active`,
      targetText: `≥ ${formatPercent(targets.adoptionRate, 0)}`,
      isBelowTarget: c.adoption < targets.adoptionRate,
    },
    {
      id: 'hours',
      label: 'Hours saved',
      value: `${formatCompact(c.hours)}h`,
      delta: p && p.hours > 0 ? (c.hours / p.hours - 1) * 100 : null,
      unit: '%',
      decimals: 1,
      higherIsBetter: true,
      helper: `${formatCompact(c.tasks)} tasks completed`,
    },
    {
      id: 'success',
      label: 'Task success rate',
      value: formatPercent(c.success),
      delta: p ? (c.success - p.success) * 100 : null,
      unit: ' pts',
      decimals: 1,
      higherIsBetter: true,
      helper: 'Weighted by task volume',
      targetText: `≥ ${formatPercent(targets.taskSuccessRate, 0)}`,
      isBelowTarget: c.success < targets.taskSuccessRate,
    },
    {
      id: 'csat',
      label: 'Satisfaction (CSAT)',
      value: `${c.csat.toFixed(2)} / 5`,
      delta: p ? c.csat - p.csat : null,
      unit: '',
      decimals: 2,
      higherIsBetter: true,
      helper: 'User feedback average',
      targetText: `≥ ${targets.csat.toFixed(1)}`,
      isBelowTarget: c.csat < targets.csat,
    },
    {
      id: 'cpt',
      label: 'Cost per task',
      value: formatCurrency(c.cpt, 2),
      delta: p && p.cpt > 0 ? (c.cpt / p.cpt - 1) * 100 : null,
      unit: '%',
      decimals: 1,
      higherIsBetter: false,
      helper: `${formatCurrency(c.cost, 0)} total spend`,
      targetText: `≤ ${formatCurrency(targets.costPerTask, 2)}`,
      isBelowTarget: c.cpt > targets.costPerTask,
    },
  ];

  return {
    kpis,
    totals: {
      tasks: c.tasks,
      cost: c.cost,
      hours: c.hours,
      users: Math.round(c.avgUsers),
    },
  };
}

export function computeTeamSummaries(
  teams: TeamConfig[],
  weekly: Record<string, WeeklyRow[]>,
  rangeWeeks: TimeRangeWeeks,
  totalWeeks: number,
  minuteValueUsd: number,
  targets: KpiTargets
): TeamSummary[] {
  const from = Math.max(0, totalWeeks - rangeWeeks);
  return teams
    .map((team) => {
      const series = (weekly[team.id] ?? []).slice(from, totalWeeks);
      const totalTasks = sumBy(series, (r) => r.tasks);
      const totalHours = sumBy(series, (r) => r.hours);
      const totalCost = sumBy(series, (r) => r.cost);
      const avgUsers = series.length > 0 ? sumBy(series, (r) => r.users) / series.length : 0;
      const adoption = team.headcount > 0 ? avgUsers / team.headcount : 0;
      const successRate =
        totalTasks > 0 ? sumBy(series, (r) => r.success * r.tasks) / totalTasks : 0;
      const csat = totalTasks > 0 ? sumBy(series, (r) => r.csat * r.tasks) / totalTasks : 0;
      const costPerTask = totalTasks > 0 ? totalCost / totalTasks : 0;
      const valueGenerated = totalHours * 60 * minuteValueUsd;
      const netRoiRatio = totalCost > 0 ? valueGenerated / totalCost : 0;

      const breaches: TeamBreach[] = [];
      if (adoption < targets.adoptionRate) {
        breaches.push({
          metric: 'adoption',
          label: 'Adoption',
          actual: formatPercent(adoption),
          target: `≥ ${formatPercent(targets.adoptionRate, 0)}`,
        });
      }
      if (successRate < targets.taskSuccessRate) {
        breaches.push({
          metric: 'success',
          label: 'Success',
          actual: formatPercent(successRate),
          target: `≥ ${formatPercent(targets.taskSuccessRate, 0)}`,
        });
      }
      if (csat < targets.csat) {
        breaches.push({
          metric: 'csat',
          label: 'CSAT',
          actual: csat.toFixed(2),
          target: `≥ ${targets.csat.toFixed(1)}`,
        });
      }
      if (costPerTask > targets.costPerTask) {
        breaches.push({
          metric: 'cost',
          label: 'Cost/task',
          actual: formatCurrency(costPerTask, 2),
          target: `≤ ${formatCurrency(targets.costPerTask, 2)}`,
        });
      }
      if (netRoiRatio < targets.roiRatio) {
        breaches.push({
          metric: 'roi',
          label: 'ROI',
          actual: `${netRoiRatio.toFixed(0)}x`,
          target: `≥ ${targets.roiRatio}x`,
        });
      }

      return {
        team,
        adoption,
        avgUsers,
        totalTasks,
        totalHours,
        totalCost,
        successRate,
        csat,
        costPerTask,
        valueGenerated,
        netRoiRatio,
        weeklySeries: series,
        breaches,
      };
    })
    .sort((a, b) => b.totalHours - a.totalHours);
}

export function computeUseCaseRoi(u: UseCaseItem, minuteValueUsd: number): number {
  if (u.cost <= 0) return 0;
  return (u.minSaved * u.success * minuteValueUsd) / u.cost;
}

export function getValueRating(roi: number): ValueRating {
  if (roi > 15) return 'High';
  if (roi > 8) return 'Medium';
  return 'Low';
}

export function computeUseCases(
  useCases: UseCaseItem[],
  rangeWeeks: TimeRangeWeeks,
  minuteValueUsd: number,
  useCaseRoiTarget = DEFAULT_TARGETS.useCaseRoiRatio
): UseCaseComputed[] {
  const scale = rangeWeeks / 12;
  return useCases.map((u) => {
    const scaledTasks = Math.round(u.tasks * scale);
    const hoursSaved = (scaledTasks * u.success * u.minSaved) / 60;
    const totalCost = scaledTasks * u.cost;
    const roi = computeUseCaseRoi(u, minuteValueUsd);
    return {
      ...u,
      scaledTasks,
      hoursSaved,
      totalCost,
      roi,
      rating: getValueRating(roi),
      belowRoiTarget: roi < useCaseRoiTarget,
    };
  });
}

export function toCsv(headers: string[], rows: (string | number)[][]): string {
  const escapeCell = (val: string | number): string => {
    const str = String(val);
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  return [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join(
    '\n'
  );
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function validateDataset(raw: unknown): { data: DashboardDataset | null; error: string | null } {
  if (!raw || typeof raw !== 'object') {
    return { data: null, error: 'JSON root must be an object with teams and useCases arrays.' };
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.teams) || obj.teams.length === 0) {
    return { data: null, error: 'Provide a non-empty "teams" array.' };
  }
  if (!Array.isArray(obj.useCases) || obj.useCases.length === 0) {
    return { data: null, error: 'Provide a non-empty "useCases" array.' };
  }

  const teams: TeamConfig[] = [];
  for (let i = 0; i < obj.teams.length; i++) {
    const t = obj.teams[i] as Record<string, unknown>;
    const name = typeof t?.name === 'string' ? t.name.trim() : '';
    if (!name) return { data: null, error: `Team at index ${i} is missing a valid name.` };
    const headcount = Number(t.headcount);
    const adopt = Number(t.adopt);
    const growth = Number(t.growth ?? 0.01);
    const success = Number(t.success);
    const minSaved = Number(t.minSaved);
    const csat = Number(t.csat);
    const cost = Number(t.cost);
    if (
      !Number.isFinite(headcount) ||
      headcount <= 0 ||
      !Number.isFinite(adopt) ||
      adopt < 0 ||
      adopt > 1 ||
      !Number.isFinite(success) ||
      success < 0 ||
      success > 1 ||
      !Number.isFinite(minSaved) ||
      minSaved < 0 ||
      !Number.isFinite(csat) ||
      csat < 1 ||
      csat > 5 ||
      !Number.isFinite(cost) ||
      cost <= 0
    ) {
      return {
        data: null,
        error: `Team "${name}" has out-of-range numeric values (adopt/success 0-1, csat 1-5, headcount/cost > 0).`,
      };
    }
    teams.push({
      id: typeof t.id === 'string' && t.id.trim() ? t.id.trim() : name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name,
      headcount: Math.round(headcount),
      adopt,
      growth: Number.isFinite(growth) ? growth : 0.01,
      success,
      minSaved,
      csat,
      cost,
    });
  }

  const useCases: UseCaseItem[] = [];
  for (let i = 0; i < obj.useCases.length; i++) {
    const u = obj.useCases[i] as Record<string, unknown>;
    const name = typeof u?.name === 'string' ? u.name.trim() : '';
    if (!name) return { data: null, error: `Use case at index ${i} is missing a valid name.` };
    const tasks = Number(u.tasks);
    const success = Number(u.success);
    const minSaved = Number(u.minSaved);
    const csat = Number(u.csat);
    const cost = Number(u.cost);
    if (
      !Number.isFinite(tasks) ||
      tasks < 0 ||
      !Number.isFinite(success) ||
      success < 0 ||
      success > 1 ||
      !Number.isFinite(minSaved) ||
      minSaved < 0 ||
      !Number.isFinite(csat) ||
      csat < 1 ||
      csat > 5 ||
      !Number.isFinite(cost) ||
      cost <= 0
    ) {
      return {
        data: null,
        error: `Use case "${name}" has out-of-range numeric values (success 0-1, csat 1-5, cost > 0).`,
      };
    }
    useCases.push({
      id: typeof u.id === 'string' && u.id.trim() ? u.id.trim() : name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name,
      tasks: Math.round(tasks),
      success,
      minSaved,
      csat,
      cost,
    });
  }

  const totalWeeks = Number(obj.totalWeeks);
  const minuteValueUsd = Number(obj.minuteValueUsd);
  const rawTargets =
    obj.targets && typeof obj.targets === 'object' ? (obj.targets as Record<string, unknown>) : {};

  const numInRange = (val: unknown, fallback: number, min: number, max: number): number => {
    const n = Number(val);
    return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
  };

  const targets: KpiTargets = {
    adoptionRate: numInRange(rawTargets.adoptionRate, DEFAULT_TARGETS.adoptionRate, 0, 1),
    taskSuccessRate: numInRange(rawTargets.taskSuccessRate, DEFAULT_TARGETS.taskSuccessRate, 0, 1),
    csat: numInRange(rawTargets.csat, DEFAULT_TARGETS.csat, 1, 5),
    costPerTask: numInRange(rawTargets.costPerTask, DEFAULT_TARGETS.costPerTask, 0.01, 100),
    roiRatio: numInRange(rawTargets.roiRatio, DEFAULT_TARGETS.roiRatio, 1, 1000),
    useCaseRoiRatio: numInRange(rawTargets.useCaseRoiRatio, DEFAULT_TARGETS.useCaseRoiRatio, 1, 200),
  };

  return {
    data: {
      totalWeeks: Number.isFinite(totalWeeks) && totalWeeks >= 4 ? Math.min(52, Math.round(totalWeeks)) : 26,
      minuteValueUsd: Number.isFinite(minuteValueUsd) && minuteValueUsd > 0 ? minuteValueUsd : 0.8,
      targets,
      sourceLabel: typeof obj.sourceLabel === 'string' && obj.sourceLabel.trim() ? obj.sourceLabel.trim() : 'Custom dataset',
      updatedAt: new Date().toISOString(),
      teams,
      useCases,
    },
    error: null,
  };
}
