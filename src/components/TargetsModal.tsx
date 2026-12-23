import { AlertTriangle, CheckCircle2, RotateCcw, X } from 'lucide-react';
import type { KpiTargets } from '../types/dashboard';
import { DEFAULT_TARGETS } from '../data/defaultData';

interface TargetsModalProps {
  open: boolean;
  targets: KpiTargets;
  teamsBelowCount: number;
  totalTeamsCount: number;
  useCasesBelowCount: number;
  totalUseCasesCount: number;
  onChange: (next: KpiTargets) => void;
  onClose: () => void;
}

export function TargetsModal({
  open,
  targets,
  teamsBelowCount,
  totalTeamsCount,
  useCasesBelowCount,
  totalUseCasesCount,
  onChange,
  onClose,
}: TargetsModalProps) {
  if (!open) return null;

  const update = (patch: Partial<KpiTargets>) => {
    onChange({ ...targets, ...patch });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="targets-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[var(--border)] flex items-start justify-between gap-3">
          <div>
            <h2 id="targets-modal-title" className="text-[16px] font-semibold text-[var(--text)]">
              KPI target thresholds
            </h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Teams and use cases outside these thresholds display warning badges.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close target settings"
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Live status summary */}
          <div
            className={`px-3.5 py-2.5 rounded-lg border text-xs flex flex-wrap items-center justify-between gap-2 ${
              teamsBelowCount > 0 || useCasesBelowCount > 0
                ? 'border-[var(--warn)]/35 bg-[var(--warn-soft)] text-[var(--warn)]'
                : 'border-[var(--good)]/30 bg-[var(--good-soft)] text-[var(--good)]'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              {teamsBelowCount > 0 || useCasesBelowCount > 0 ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              {teamsBelowCount === 0 && useCasesBelowCount === 0
                ? 'All teams and use cases meet target'
                : `${teamsBelowCount} of ${totalTeamsCount} teams · ${useCasesBelowCount} of ${totalUseCasesCount} use cases below target`}
            </span>
          </div>

          <div className="space-y-3.5">
            {/* Adoption rate */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="target-adoption" className="font-medium text-[var(--text)]">
                  Minimum adoption rate
                </label>
                <span className="font-mono font-semibold tabular-nums text-[var(--text)]">
                  {Math.round(targets.adoptionRate * 100)}%
                </span>
              </div>
              <input
                id="target-adoption"
                type="range"
                min={0.1}
                max={0.95}
                step={0.05}
                value={targets.adoptionRate}
                onChange={(e) => update({ adoptionRate: Number(e.target.value) })}
                className="w-full accent-[var(--accent)]"
              />
            </div>

            {/* Task success rate */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="target-success" className="font-medium text-[var(--text)]">
                  Minimum task success rate
                </label>
                <span className="font-mono font-semibold tabular-nums text-[var(--text)]">
                  {Math.round(targets.taskSuccessRate * 100)}%
                </span>
              </div>
              <input
                id="target-success"
                type="range"
                min={0.5}
                max={0.98}
                step={0.01}
                value={targets.taskSuccessRate}
                onChange={(e) => update({ taskSuccessRate: Number(e.target.value) })}
                className="w-full accent-[var(--accent)]"
              />
            </div>

            {/* CSAT */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="target-csat" className="font-medium text-[var(--text)]">
                  Minimum satisfaction (CSAT)
                </label>
                <span className="font-mono font-semibold tabular-nums text-[var(--text)]">
                  {targets.csat.toFixed(1)} / 5
                </span>
              </div>
              <input
                id="target-csat"
                type="range"
                min={3.0}
                max={4.9}
                step={0.1}
                value={targets.csat}
                onChange={(e) => update({ csat: Number(e.target.value) })}
                className="w-full accent-[var(--accent)]"
              />
            </div>

            {/* Cost per task & ROI numeric inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[var(--text)]">Max cost / task ($)</span>
                <input
                  type="number"
                  min={0.01}
                  max={10}
                  step={0.01}
                  value={targets.costPerTask}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (Number.isFinite(val) && val > 0) update({ costPerTask: val });
                  }}
                  className="h-9 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] font-mono text-[13px] tabular-nums text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[var(--text)]">Min team ROI (x)</span>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  step={5}
                  value={targets.roiRatio}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (Number.isFinite(val) && val >= 1) update({ roiRatio: Math.round(val) });
                  }}
                  className="h-9 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] font-mono text-[13px] tabular-nums text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                />
              </label>

              <label className="flex flex-col gap-1 text-xs">
                <span className="font-medium text-[var(--text)]">Min use-case ROI (x)</span>
                <input
                  type="number"
                  min={1}
                  max={200}
                  step={1}
                  value={targets.useCaseRoiRatio}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (Number.isFinite(val) && val >= 1) update({ useCaseRoiRatio: Math.round(val) });
                  }}
                  className="h-9 px-2.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] font-mono text-[13px] tabular-nums text-[var(--text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                />
              </label>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-[var(--border)] bg-[var(--surface-subtle)]/50 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onChange(DEFAULT_TARGETS)}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Reset targets
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 rounded-lg bg-[var(--accent)] text-white text-xs font-medium hover:opacity-95 transition-opacity cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
