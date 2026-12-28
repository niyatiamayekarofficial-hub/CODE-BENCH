import { AlertCircle, CheckCircle2, Download, Table2 } from 'lucide-react';
import type { QueryResult } from '../lib/sqlEngine';

interface ResultTableProps {
  result: QueryResult | null;
  emptyPrompt?: string;
  compact?: boolean;
  filename?: string;
}

function escapeCsvCell(val: string | number | null): string {
  if (val === null) return '';
  const str = String(val);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function ResultTable({
  result,
  emptyPrompt = 'Run a query to inspect results here.',
  compact = false,
  filename = 'query-results.csv',
}: ResultTableProps) {
  if (!result) {
    return (
      <div className="flex flex-col items-center justify-center border border-dashed border-border-soft bg-card px-6 py-10 text-center">
        <Table2 className="mb-2.5 h-5 w-5 text-ink-faint" strokeWidth={1.6} />
        <p className="text-sm text-ink-dim">{emptyPrompt}</p>
      </div>
    );
  }

  if (!result.ok) {
    return (
      <div className="border-2 border-accent bg-err-bg px-4 py-3.5 shadow-print-sm">
        <div className="flex items-start gap-2.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-accent">
              Query Error
            </p>
            <p className="font-mono text-[13px] text-err-ink break-words">{result.error}</p>
            {result.hint && (
              <p className="pt-1 text-sm text-err-ink/85">{result.hint}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (result.columns.length === 0) {
    return (
      <div className="flex items-start gap-2.5 border-2 border-border-heavy bg-panel px-4 py-3.5 shadow-print-sm">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ok-text" />
        <div className="text-sm text-ink">
          <p className="font-medium">{result.message || 'Statement executed successfully.'}</p>
          <p className="mt-0.5 font-mono text-xs text-ink-dim tabular-nums">
            {result.durationMs} ms
          </p>
        </div>
      </div>
    );
  }

  const handleDownloadCsv = () => {
    const header = result.columns.map(escapeCsvCell).join(',');
    const rows = result.values.map((row) => row.map(escapeCsvCell).join(','));
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="overflow-hidden border-2 border-border-heavy bg-card shadow-print-sm">
      <div className="flex items-center justify-between gap-4 border-b border-border-soft bg-sage px-3.5 py-2">
        <div className="flex items-center gap-2 font-mono text-[0.72rem] font-semibold uppercase text-ink tabular-nums">
          <span>
            {result.values.length} {result.values.length === 1 ? 'row' : 'rows'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {result.columns.length} {result.columns.length === 1 ? 'col' : 'cols'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{result.durationMs} ms</span>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex items-center gap-1.5 border border-border-heavy bg-card px-2.5 py-1 font-mono text-[0.7rem] font-bold uppercase tracking-[0.04em] text-ink hover:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          Download CSV
        </button>
      </div>

      {result.values.length === 0 ? (
        <div className="px-4 py-8 text-center text-sm text-ink-dim">
          Query returned 0 matching rows.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-border-heavy bg-panel">
                {result.columns.map((col, idx) => (
                  <th
                    key={`${col}-${idx}`}
                    className={`font-mono text-[12px] font-bold text-ink whitespace-nowrap ${
                      compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
                    }`}
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-soft">
              {result.values.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-bg transition-colors duration-100">
                  {row.map((cell, cIdx) => {
                    const isNull = cell === null;
                    const isNum = typeof cell === 'number';
                    return (
                      <td
                        key={cIdx}
                        className={`font-mono text-[13px] whitespace-nowrap ${
                          compact ? 'px-3 py-1.5' : 'px-3.5 py-2'
                        } ${
                          isNull
                            ? 'italic text-ink-faint'
                            : isNum
                            ? 'font-medium text-ink tabular-nums'
                            : 'text-ink'
                        }`}
                      >
                        {isNull ? 'NULL' : String(cell)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
