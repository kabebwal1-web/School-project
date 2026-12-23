import { AlertTriangle, ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';
import type { KPIValue } from '../types/dashboard';

interface KpiStripProps {
  kpis: KPIValue[];
}

export function KpiStrip({ kpis }: KpiStripProps) {
  return (
    <section
      aria-label="Key performance indicators"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5"
    >
      {kpis.map((kpi) => {
        const hasDelta = kpi.delta !== null && Number.isFinite(kpi.delta);
        const isPositiveTrend = hasDelta
          ? kpi.higherIsBetter
            ? kpi.delta! >= 0
            : kpi.delta! <= 0
          : true;
        const isNeutral = hasDelta && Math.abs(kpi.delta!) < 0.01;
        const isUp = hasDelta && kpi.delta! >= 0;
        const belowTarget = Boolean(kpi.isBelowTarget);

        return (
          <div
            key={kpi.id}
            className={`bg-[var(--surface)] border rounded-xl p-4 flex flex-col justify-between min-w-0 ${
              belowTarget ? 'border-[var(--bad)]/45' : 'border-[var(--border)]'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div className="text-[13px] font-medium text-[var(--muted)] truncate">
                  {kpi.label}
                </div>
                {belowTarget && (
                  <span
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--bad-soft)] text-[var(--bad)] text-[11px] font-semibold shrink-0 whitespace-nowrap"
                    title={`Target ${kpi.targetText}`}
                  >
                    <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                    Alert
                  </span>
                )}
              </div>
              <div className="mt-1.5 font-mono text-[26px] leading-tight font-semibold tracking-tight text-[var(--text)] tabular-nums">
                {kpi.value}
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-[var(--grid)] flex flex-col gap-1">
              {hasDelta ? (
                <div
                  className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
                    isNeutral
                      ? 'text-[var(--muted)]'
                      : isPositiveTrend
                        ? 'text-[var(--good)]'
                        : 'text-[var(--bad)]'
                  }`}
                >
                  {isNeutral ? (
                    <Minus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : isUp ? (
                    <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <ArrowDownRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">
                    {isUp ? '+' : '-'}
                    {Math.abs(kpi.delta!).toFixed(kpi.decimals)}
                    {kpi.unit} vs prior
                  </span>
                </div>
              ) : (
                <div className="text-xs text-[var(--muted)]">No prior period</div>
              )}
              <div className="flex items-center justify-between gap-2 text-xs text-[var(--muted)]">
                <span className="truncate">{kpi.helper}</span>
                {kpi.targetText && (
                  <span
                    className={`font-mono text-[11px] tabular-nums shrink-0 whitespace-nowrap ${
                      belowTarget ? 'text-[var(--bad)] font-medium' : 'text-[var(--muted)]'
                    }`}
                  >
                    {kpi.targetText}
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </section>
  );
}
