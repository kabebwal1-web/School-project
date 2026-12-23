import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowDown, ArrowUp, ArrowUpDown, Search } from 'lucide-react';
import type { UseCaseComputed } from '../types/dashboard';
import { formatCurrency, formatPercent } from '../utils/analytics';

type SortKey = 'name' | 'scaledTasks' | 'success' | 'minSaved' | 'hoursSaved' | 'csat' | 'cost' | 'roi';

interface UseCaseTableProps {
  rows: UseCaseComputed[];
  rangeWeeks: number;
  roiTarget?: number;
  title?: string;
  showSearch?: boolean;
  onExportCsv?: () => void;
}

const COLUMNS: { key: SortKey; label: string; numeric?: boolean }[] = [
  { key: 'name', label: 'Use case' },
  { key: 'scaledTasks', label: 'Tasks', numeric: true },
  { key: 'success', label: 'Success', numeric: true },
  { key: 'minSaved', label: 'Min saved / task', numeric: true },
  { key: 'hoursSaved', label: 'Hours saved', numeric: true },
  { key: 'csat', label: 'CSAT', numeric: true },
  { key: 'cost', label: 'Cost / task', numeric: true },
  { key: 'roi', label: 'Value rating', numeric: true },
];

export function UseCaseTable({
  rows,
  rangeWeeks,
  roiTarget,
  title = 'Use-case performance',
  showSearch = true,
  onExportCsv,
}: UseCaseTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('scaledTasks');
  const [sortDir, setSortDir] = useState<1 | -1>(-1);
  const [query, setQuery] = useState('');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === -1 ? 1 : -1));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' ? 1 : -1);
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows;
    return [...list].sort((a, b) => {
      if (sortKey === 'name') {
        return a.name.localeCompare(b.name) * sortDir;
      }
      return (a[sortKey] - b[sortKey]) * sortDir;
    });
  }, [rows, query, sortKey, sortDir]);

  return (
    <section className="bg-[var(--surface)] border border-[var(--border)] rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--text)]">{title}</h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Scaled to last {rangeWeeks} weeks · Click any column header to sort
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          {showSearch && (
            <div className="relative">
              <Search
                className="w-3.5 h-3.5 text-[var(--muted)] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter use cases"
                aria-label="Filter use cases"
                className="h-9 pl-8 pr-3 w-48 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              />
            </div>
          )}
          {onExportCsv && (
            <button
              type="button"
              onClick={onExportCsv}
              className="h-9 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-subtle)] text-xs font-medium text-[var(--text)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
            >
              Export CSV
            </button>
          )}
        </div>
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
                    className={`px-4 py-2.5 font-medium text-[var(--muted)] whitespace-nowrap ${
                      col.numeric ? 'text-right' : 'text-left'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort(col.key)}
                      className={`inline-flex items-center gap-1 hover:text-[var(--text)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded ${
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
            {filteredAndSorted.length === 0 ? (
              <tr>
                <td colSpan={COLUMNS.length} className="px-5 py-10 text-center text-sm text-[var(--muted)]">
                  No use cases match "{query}".
                </td>
              </tr>
            ) : (
              filteredAndSorted.map((u) => {
                const ratingColor =
                  u.rating === 'High'
                    ? 'text-[var(--good)]'
                    : u.rating === 'Medium'
                      ? 'text-[var(--warn)]'
                      : 'text-[var(--bad)]';

                return (
                  <tr
                    key={u.id}
                    className="h-11 border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-subtle)]/60 transition-colors"
                  >
                    <td className="px-4 py-2.5 font-medium text-[var(--text)] whitespace-nowrap">
                      {u.name}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                      {u.scaledTasks.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                      {formatPercent(u.success)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                      {u.minSaved} min
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--text)] font-medium">
                      {Math.round(u.hoursSaved).toLocaleString()}h
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                      {u.csat.toFixed(1)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                      {formatCurrency(u.cost)}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      {u.belowRoiTarget ? (
                        <span
                          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--bad-soft)] text-[var(--bad)] text-xs font-semibold mr-1.5"
                          title={roiTarget ? `Below ${roiTarget}x ROI target` : 'Below ROI target'}
                        >
                          <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                          Below target
                        </span>
                      ) : (
                        <span className={`font-semibold ${ratingColor}`}>{u.rating}</span>
                      )}
                      <span className="ml-1 font-mono text-xs text-[var(--muted)] tabular-nums">
                        {u.roi.toFixed(1)}x
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
