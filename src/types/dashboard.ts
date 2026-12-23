export interface TeamConfig {
  id: string;
  name: string;
  headcount: number;
  /** Baseline adoption ratio (0 - 1) in week 1 */
  adopt: number;
  /** Weekly adoption growth rate (e.g. 0.012 = +1.2% per week) */
  growth: number;
  /** Baseline task success rate (0 - 1) */
  success: number;
  /** Average minutes saved per successful task */
  minSaved: number;
  /** Average satisfaction score (1 - 5) */
  csat: number;
  /** Relative cost index matching the original model (cost = tasks * costIndex / 10) */
  cost: number;
}

export interface UseCaseItem {
  id: string;
  name: string;
  /** Baseline task volume for a 12-week window */
  tasks: number;
  /** Task success rate (0 - 1) */
  success: number;
  /** Minutes saved per completed task */
  minSaved: number;
  /** Satisfaction score (1 - 5) */
  csat: number;
  /** Cost per task in USD */
  cost: number;
}

export interface WeeklyRow {
  week: number;
  users: number;
  tasks: number;
  success: number;
  hours: number;
  cost: number;
  csat: number;
}

export interface KpiTargets {
  /** Minimum adoption rate ratio (0 - 1) */
  adoptionRate: number;
  /** Minimum task success rate ratio (0 - 1) */
  taskSuccessRate: number;
  /** Minimum satisfaction score (1 - 5) */
  csat: number;
  /** Maximum cost per task in USD */
  costPerTask: number;
  /** Minimum team estimated ROI multiple (e.g. 150 = 150x) */
  roiRatio: number;
  /** Minimum use-case value ROI multiple (e.g. 15 = 15x) */
  useCaseRoiRatio: number;
}

export interface TeamBreach {
  metric: 'adoption' | 'success' | 'csat' | 'cost' | 'roi';
  label: string;
  actual: string;
  target: string;
}

export interface DashboardDataset {
  totalWeeks: number;
  minuteValueUsd: number;
  teams: TeamConfig[];
  useCases: UseCaseItem[];
  targets: KpiTargets;
  updatedAt: string;
  sourceLabel: string;
}

export type TimeRangeWeeks = 4 | 12 | 26;

export type NavSection = 'overview' | 'teams' | 'use-cases' | 'data';

export type ValueRating = 'High' | 'Medium' | 'Low';

export interface KPIValue {
  id: string;
  label: string;
  value: string;
  delta: number | null;
  unit: string;
  decimals: number;
  higherIsBetter: boolean;
  helper: string;
  targetText?: string;
  isBelowTarget?: boolean;
}

export interface UseCaseComputed extends UseCaseItem {
  scaledTasks: number;
  hoursSaved: number;
  totalCost: number;
  roi: number;
  rating: ValueRating;
  belowRoiTarget: boolean;
}

export interface TeamSummary {
  team: TeamConfig;
  adoption: number;
  avgUsers: number;
  totalTasks: number;
  totalHours: number;
  totalCost: number;
  successRate: number;
  csat: number;
  costPerTask: number;
  valueGenerated: number;
  netRoiRatio: number;
  weeklySeries: WeeklyRow[];
  breaches: TeamBreach[];
}
