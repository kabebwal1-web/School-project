import type { DashboardDataset, KpiTargets } from '../types/dashboard';

export const TOTAL_WEEKS_DEFAULT = 26;
export const STORAGE_KEY = 'ai-effectiveness-dashboard-data-v1';
export const THEME_STORAGE_KEY = 'ai-effectiveness-dashboard-theme-v1';

export const DEFAULT_TARGETS: KpiTargets = {
  adoptionRate: 0.6,
  taskSuccessRate: 0.8,
  csat: 4.1,
  costPerTask: 0.09,
  roiRatio: 150,
  useCaseRoiRatio: 15,
};

export const DEFAULT_DATASET: DashboardDataset = {
  totalWeeks: TOTAL_WEEKS_DEFAULT,
  minuteValueUsd: 0.8,
  targets: DEFAULT_TARGETS,
  sourceLabel: 'Sample dataset',
  updatedAt: '2026-12-22T00:00:00.000Z',
  teams: [
    {
      id: 'engineering',
      name: 'Engineering',
      headcount: 120,
      adopt: 0.58,
      growth: 0.012,
      success: 0.86,
      minSaved: 22,
      csat: 4.4,
      cost: 0.9,
    },
    {
      id: 'support',
      name: 'Support',
      headcount: 90,
      adopt: 0.45,
      growth: 0.016,
      success: 0.81,
      minSaved: 15,
      csat: 4.1,
      cost: 0.5,
    },
    {
      id: 'marketing',
      name: 'Marketing',
      headcount: 40,
      adopt: 0.5,
      growth: 0.014,
      success: 0.78,
      minSaved: 25,
      csat: 4.2,
      cost: 0.7,
    },
    {
      id: 'sales',
      name: 'Sales',
      headcount: 70,
      adopt: 0.35,
      growth: 0.018,
      success: 0.74,
      minSaved: 12,
      csat: 3.9,
      cost: 0.6,
    },
    {
      id: 'finance',
      name: 'Finance',
      headcount: 30,
      adopt: 0.28,
      growth: 0.01,
      success: 0.83,
      minSaved: 30,
      csat: 4.0,
      cost: 1.1,
    },
    {
      id: 'hr',
      name: 'HR',
      headcount: 20,
      adopt: 0.3,
      growth: 0.011,
      success: 0.79,
      minSaved: 18,
      csat: 4.3,
      cost: 0.6,
    },
  ],
  useCases: [
    {
      id: 'code-gen',
      name: 'Code generation & review',
      tasks: 5200,
      success: 0.87,
      minSaved: 24,
      csat: 4.5,
      cost: 1.0,
    },
    {
      id: 'customer-reply',
      name: 'Customer reply drafting',
      tasks: 4100,
      success: 0.82,
      minSaved: 11,
      csat: 4.1,
      cost: 0.4,
    },
    {
      id: 'doc-summary',
      name: 'Document summarization',
      tasks: 3600,
      success: 0.9,
      minSaved: 14,
      csat: 4.4,
      cost: 0.5,
    },
    {
      id: 'content-writing',
      name: 'Content writing',
      tasks: 2400,
      success: 0.76,
      minSaved: 28,
      csat: 4.0,
      cost: 0.8,
    },
    {
      id: 'data-analysis',
      name: 'Data analysis',
      tasks: 1500,
      success: 0.72,
      minSaved: 35,
      csat: 3.9,
      cost: 1.3,
    },
    {
      id: 'meeting-notes',
      name: 'Meeting notes',
      tasks: 1900,
      success: 0.91,
      minSaved: 9,
      csat: 4.6,
      cost: 0.3,
    },
  ],
};

export function slugifyId(name: string): string {
  const base = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return base || `item-${Date.now()}`;
}
