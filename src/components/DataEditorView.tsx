import { useRef, useState } from 'react';
import { Download, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { DEFAULT_TARGETS, slugifyId } from '../data/defaultData';
import type { DashboardDataset, KpiTargets, TeamConfig, UseCaseItem } from '../types/dashboard';
import { formatCurrency, triggerFileDownload, validateDataset } from '../utils/analytics';

interface DataEditorViewProps {
  dataset: DashboardDataset;
  onUpdateDataset: (next: DashboardDataset) => void;
  onResetDefaults: () => void;
}

export function DataEditorView({
  dataset,
  onUpdateDataset,
  onResetDefaults,
}: DataEditorViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [jsonDraft, setJsonDraft] = useState('');
  const [statusMessage, setStatusMessage] = useState<{
    kind: 'ok' | 'error';
    text: string;
  } | null>(null);

  const patchTargets = (patch: Partial<KpiTargets>) => {
    onUpdateDataset({
      ...dataset,
      updatedAt: new Date().toISOString(),
      targets: { ...dataset.targets, ...patch },
    });
  };

  const patchTeam = (id: string, patch: Partial<TeamConfig>) => {
    onUpdateDataset({
      ...dataset,
      sourceLabel: 'Edited locally',
      updatedAt: new Date().toISOString(),
      teams: dataset.teams.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    });
  };

  const addTeam = () => {
    const name = `Team ${dataset.teams.length + 1}`;
    const newTeam: TeamConfig = {
      id: `${slugifyId(name)}-${Date.now().toString(36).slice(-4)}`,
      name,
      headcount: 25,
      adopt: 0.35,
      growth: 0.012,
      success: 0.8,
      minSaved: 18,
      csat: 4.1,
      cost: 0.7,
    };
    onUpdateDataset({
      ...dataset,
      sourceLabel: 'Edited locally',
      updatedAt: new Date().toISOString(),
      teams: [...dataset.teams, newTeam],
    });
  };

  const removeTeam = (id: string) => {
    if (dataset.teams.length <= 1) {
      setStatusMessage({ kind: 'error', text: 'At least one team is required.' });
      return;
    }
    onUpdateDataset({
      ...dataset,
      sourceLabel: 'Edited locally',
      updatedAt: new Date().toISOString(),
      teams: dataset.teams.filter((t) => t.id !== id),
    });
  };

  const patchUseCase = (id: string, patch: Partial<UseCaseItem>) => {
    onUpdateDataset({
      ...dataset,
      sourceLabel: 'Edited locally',
      updatedAt: new Date().toISOString(),
      useCases: dataset.useCases.map((u) => (u.id === id ? { ...u, ...patch } : u)),
    });
  };

  const addUseCase = () => {
    const name = `Use case ${dataset.useCases.length + 1}`;
    const newUc: UseCaseItem = {
      id: `${slugifyId(name)}-${Date.now().toString(36).slice(-4)}`,
      name,
      tasks: 1000,
      success: 0.82,
      minSaved: 16,
      csat: 4.2,
      cost: 0.6,
    };
    onUpdateDataset({
      ...dataset,
      sourceLabel: 'Edited locally',
      updatedAt: new Date().toISOString(),
      useCases: [...dataset.useCases, newUc],
    });
  };

  const removeUseCase = (id: string) => {
    if (dataset.useCases.length <= 1) {
      setStatusMessage({ kind: 'error', text: 'At least one use case is required.' });
      return;
    }
    onUpdateDataset({
      ...dataset,
      sourceLabel: 'Edited locally',
      updatedAt: new Date().toISOString(),
      useCases: dataset.useCases.filter((u) => u.id !== id),
    });
  };

  const handleExportJson = () => {
    triggerFileDownload(
      'ai-effectiveness-data.json',
      JSON.stringify(dataset, null, 2),
      'application/json'
    );
    setStatusMessage({ kind: 'ok', text: 'Exported dataset as ai-effectiveness-data.json.' });
  };

  const applyRawJson = (rawText: string) => {
    try {
      const parsed = JSON.parse(rawText);
      const { data, error } = validateDataset(parsed);
      if (error || !data) {
        setStatusMessage({ kind: 'error', text: error ?? 'Invalid JSON format.' });
        return;
      }
      onUpdateDataset(data);
      setJsonDraft('');
      setStatusMessage({
        kind: 'ok',
        text: `Imported ${data.teams.length} teams and ${data.useCases.length} use cases.`,
      });
    } catch {
      setStatusMessage({ kind: 'error', text: 'Could not parse JSON. Check syntax and try again.' });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        applyRawJson(reader.result);
      }
    };
    reader.onerror = () => {
      setStatusMessage({ kind: 'error', text: 'Failed to read selected file.' });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const inputCls =
    'h-8 px-2 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[13px] font-mono tabular-nums text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]';

  return (
    <div className="space-y-5">
      {/* Top actions & assumptions */}
      <section className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text)]">Dataset & assumptions</h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Changes save automatically in your browser · Source: {dataset.sourceLabel}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleFileUpload}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Import JSON
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDefaults();
                setStatusMessage({ kind: 'ok', text: 'Restored default sample dataset.' });
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-xs font-medium text-[var(--text)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset defaults
            </button>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[var(--grid)] flex flex-wrap items-center gap-6">
          <label className="flex flex-col gap-1.5 text-xs text-[var(--muted)]">
            <span>
              Value of time saved per minute ({formatCurrency(dataset.minuteValueUsd)}/min ·{' '}
              {formatCurrency(dataset.minuteValueUsd * 60, 0)}/hr)
            </span>
            <input
              type="range"
              min={0.25}
              max={3.0}
              step={0.05}
              value={dataset.minuteValueUsd}
              onChange={(e) =>
                onUpdateDataset({
                  ...dataset,
                  minuteValueUsd: Number(e.target.value),
                  updatedAt: new Date().toISOString(),
                })
              }
              className="w-64 accent-[var(--accent)]"
            />
          </label>
        </div>

        <div className="mt-5 pt-4 border-t border-[var(--grid)] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-xs text-[var(--muted)]">
              <span>Min adoption (%)</span>
              <input
                type="number"
                min={5}
                max={99}
                step={5}
                value={Math.round(dataset.targets.adoptionRate * 100)}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n)) patchTargets({ adoptionRate: Math.min(1, Math.max(0, n / 100)) });
                }}
                className={`${inputCls} w-20 text-right`}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--muted)]">
              <span>Min success (%)</span>
              <input
                type="number"
                min={10}
                max={99}
                step={1}
                value={Math.round(dataset.targets.taskSuccessRate * 100)}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n)) patchTargets({ taskSuccessRate: Math.min(1, Math.max(0, n / 100)) });
                }}
                className={`${inputCls} w-20 text-right`}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--muted)]">
              <span>Min CSAT</span>
              <input
                type="number"
                min={1}
                max={5}
                step={0.1}
                value={dataset.targets.csat}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n)) patchTargets({ csat: Math.min(5, Math.max(1, n)) });
                }}
                className={`${inputCls} w-20 text-right`}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--muted)]">
              <span>Max cost/task ($)</span>
              <input
                type="number"
                min={0.01}
                step={0.01}
                value={dataset.targets.costPerTask}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n) && n > 0) patchTargets({ costPerTask: n });
                }}
                className={`${inputCls} w-24 text-right`}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--muted)]">
              <span>Min team ROI (x)</span>
              <input
                type="number"
                min={1}
                step={5}
                value={dataset.targets.roiRatio}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n) && n >= 1) patchTargets({ roiRatio: Math.round(n) });
                }}
                className={`${inputCls} w-24 text-right`}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[var(--muted)]">
              <span>Min use-case ROI (x)</span>
              <input
                type="number"
                min={1}
                step={1}
                value={dataset.targets.useCaseRoiRatio}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n) && n >= 1) patchTargets({ useCaseRoiRatio: Math.round(n) });
                }}
                className={`${inputCls} w-24 text-right`}
              />
            </label>
          </div>
          <button
            type="button"
            onClick={() => patchTargets(DEFAULT_TARGETS)}
            className="h-8 px-2.5 rounded-md text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer whitespace-nowrap"
          >
            Reset targets
          </button>
        </div>

        {statusMessage && (
          <div
            role="status"
            className={`mt-4 text-xs font-medium px-3 py-2 rounded-lg border ${
              statusMessage.kind === 'ok'
                ? 'border-[var(--good)]/30 bg-[var(--good-soft)] text-[var(--good)]'
                : 'border-[var(--bad)]/30 bg-[var(--bad-soft)] text-[var(--bad)]'
            }`}
          >
            {statusMessage.text}
          </div>
        )}
      </section>

      {/* Teams editor */}
      <section className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text)]">Teams ({dataset.teams.length})</h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Baseline seat counts, adoption, growth, success rate, time savings, and cost index
            </p>
          </div>
          <button
            type="button"
            onClick={addTeam}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--accent)] text-white text-xs font-medium hover:opacity-95 transition-opacity cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add team
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="bg-[var(--surface-subtle)]/60 border-b border-[var(--border)] text-[var(--muted)]">
                <th className="px-4 py-2.5 text-left font-medium">Name</th>
                <th className="px-2 py-2.5 text-right font-medium">Seats</th>
                <th className="px-2 py-2.5 text-right font-medium">Adopt (0–1)</th>
                <th className="px-2 py-2.5 text-right font-medium">Growth/wk</th>
                <th className="px-2 py-2.5 text-right font-medium">Success (0–1)</th>
                <th className="px-2 py-2.5 text-right font-medium">Min saved</th>
                <th className="px-2 py-2.5 text-right font-medium">CSAT (1–5)</th>
                <th className="px-2 py-2.5 text-right font-medium">Cost idx</th>
                <th className="px-3 py-2.5 text-right font-medium">Remove</th>
              </tr>
            </thead>
            <tbody>
              {dataset.teams.map((t) => (
                <tr key={t.id} className="border-b border-[var(--border)] last:border-b-0">
                  <td className="px-4 py-2">
                    <input
                      type="text"
                      value={t.name}
                      onChange={(e) => patchTeam(t.id, { name: e.target.value })}
                      className="h-8 px-2 w-36 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[13px] text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                      aria-label={`Team name ${t.name}`}
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <input
                      type="number"
                      min={1}
                      step={1}
                      value={t.headcount}
                      onChange={(e) => patchTeam(t.id, { headcount: Math.max(1, Number(e.target.value) || 1) })}
                      className={`${inputCls} w-16 text-right`}
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <input
                      type="number"
                      min={0}
                      max={1}
                      step={0.01}
                      value={t.adopt}
                      onChange={(e) => patchTeam(t.id, { adopt: Math.min(1, Math.max(0, Number(e.target.value) || 0)) })}
                      className={`${inputCls} w-16 text-right`}
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <input
                      type="number"
                      min={-0.05}
                      max={0.1}
                      step={0.002}
                      value={t.growth}
                      onChange={(e) => patchTeam(t.id, { growth: Number(e.target.value) || 0 })}
                      className={`${inputCls} w-18 text-right`}
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <input
                      type="number"
                      min={0}
                      max={1}
                      step={0.01}
                      value={t.success}
                      onChange={(e) => patchTeam(t.id, { success: Math.min(1, Math.max(0, Number(e.target.value) || 0)) })}
                      className={`${inputCls} w-16 text-right`}
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={t.minSaved}
                      onChange={(e) => patchTeam(t.id, { minSaved: Math.max(0, Number(e.target.value) || 0) })}
                      className={`${inputCls} w-16 text-right`}
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <input
                      type="number"
                      min={1}
                      max={5}
                      step={0.1}
                      value={t.csat}
                      onChange={(e) => patchTeam(t.id, { csat: Math.min(5, Math.max(1, Number(e.target.value) || 1)) })}
                      className={`${inputCls} w-16 text-right`}
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <input
                      type="number"
                      min={0.1}
                      step={0.1}
                      value={t.cost}
                      onChange={(e) => patchTeam(t.id, { cost: Math.max(0.1, Number(e.target.value) || 0.1) })}
                      className={`${inputCls} w-16 text-right`}
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => removeTeam(t.id)}
                      aria-label={`Remove ${t.name}`}
                      className="p-1.5 rounded-md text-[var(--muted)] hover:text-[var(--bad)] hover:bg-[var(--bad-soft)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Use cases editor */}
      <section className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text)]">
              Use cases ({dataset.useCases.length})
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              12-week baseline volumes, success rate, minutes saved, CSAT, and cost per task (USD)
            </p>
          </div>
          <button
            type="button"
            onClick={addUseCase}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[var(--accent)] text-white text-xs font-medium hover:opacity-95 transition-opacity cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Add use case
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="bg-[var(--surface-subtle)]/60 border-b border-[var(--border)] text-[var(--muted)]">
                <th className="px-4 py-2.5 text-left font-medium">Name</th>
                <th className="px-2 py-2.5 text-right font-medium">Tasks (12w)</th>
                <th className="px-2 py-2.5 text-right font-medium">Success (0–1)</th>
                <th className="px-2 py-2.5 text-right font-medium">Min saved</th>
                <th className="px-2 py-2.5 text-right font-medium">CSAT (1–5)</th>
                <th className="px-2 py-2.5 text-right font-medium">Cost / task ($)</th>
                <th className="px-3 py-2.5 text-right font-medium">Remove</th>
              </tr>
            </thead>
            <tbody>
              {dataset.useCases.map((u) => (
                <tr key={u.id} className="border-b border-[var(--border)] last:border-b-0">
                  <td className="px-4 py-2">
                    <input
                      type="text"
                      value={u.name}
                      onChange={(e) => patchUseCase(u.id, { name: e.target.value })}
                      className="h-8 px-2 w-56 rounded-md border border-[var(--border)] bg-[var(--bg)] text-[13px] text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                      aria-label={`Use case name ${u.name}`}
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <input
                      type="number"
                      min={0}
                      step={50}
                      value={u.tasks}
                      onChange={(e) => patchUseCase(u.id, { tasks: Math.max(0, Number(e.target.value) || 0) })}
                      className={`${inputCls} w-20 text-right`}
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <input
                      type="number"
                      min={0}
                      max={1}
                      step={0.01}
                      value={u.success}
                      onChange={(e) => patchUseCase(u.id, { success: Math.min(1, Math.max(0, Number(e.target.value) || 0)) })}
                      className={`${inputCls} w-16 text-right`}
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={u.minSaved}
                      onChange={(e) => patchUseCase(u.id, { minSaved: Math.max(0, Number(e.target.value) || 0) })}
                      className={`${inputCls} w-16 text-right`}
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <input
                      type="number"
                      min={1}
                      max={5}
                      step={0.1}
                      value={u.csat}
                      onChange={(e) => patchUseCase(u.id, { csat: Math.min(5, Math.max(1, Number(e.target.value) || 1)) })}
                      className={`${inputCls} w-16 text-right`}
                    />
                  </td>
                  <td className="px-2 py-2 text-right">
                    <input
                      type="number"
                      min={0.05}
                      step={0.05}
                      value={u.cost}
                      onChange={(e) => patchUseCase(u.id, { cost: Math.max(0.05, Number(e.target.value) || 0.05) })}
                      className={`${inputCls} w-18 text-right`}
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => removeUseCase(u.id)}
                      aria-label={`Remove ${u.name}`}
                      className="p-1.5 rounded-md text-[var(--muted)] hover:text-[var(--bad)] hover:bg-[var(--bad-soft)] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Paste JSON */}
      <section className="bg-[var(--surface)] border border-[var(--border)] rounded-xl p-5">
        <h2 className="text-[15px] font-semibold text-[var(--text)]">Paste JSON payload</h2>
        <p className="text-xs text-[var(--muted)] mt-0.5">
          Paste a JSON export matching the schema (<code>teams</code> and <code>useCases</code> arrays) to replace the current dataset.
        </p>
        <textarea
          value={jsonDraft}
          onChange={(e) => setJsonDraft(e.target.value)}
          rows={5}
          placeholder='{"totalWeeks": 26, "minuteValueUsd": 0.8, "teams": [...], "useCases": [...]}'
          className="mt-3 w-full rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        />
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            disabled={!jsonDraft.trim()}
            onClick={() => applyRawJson(jsonDraft)}
            className="h-9 px-4 rounded-lg bg-[var(--accent)] text-white text-xs font-medium disabled:opacity-40 hover:opacity-95 transition-opacity cursor-pointer"
          >
            Apply JSON
          </button>
        </div>
      </section>
    </div>
  );
}
