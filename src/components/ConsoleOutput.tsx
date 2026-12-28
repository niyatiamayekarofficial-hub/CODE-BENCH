import { useState } from 'react';
import { AlertCircle, Terminal } from 'lucide-react';
import type { RunOutput } from '../lib/types';

interface ConsoleOutputProps {
  output: RunOutput | null;
  emptyPrompt?: string;
}

export function ConsoleOutput({
  output,
  emptyPrompt = 'Run your code to view output here.',
}: ConsoleOutputProps) {
  const [docMode, setDocMode] = useState<'json' | 'table'>('json');

  if (!output) {
    return (
      <div className="flex flex-col items-center justify-center border border-dashed border-border-soft bg-card px-6 py-10 text-center">
        <Terminal className="mb-2.5 h-5 w-5 text-ink-faint" strokeWidth={1.6} />
        <p className="text-sm text-ink-dim">{emptyPrompt}</p>
      </div>
    );
  }

  const hasDocs = Array.isArray(output.documents);
  const docs = output.documents ?? [];
  const docKeys =
    hasDocs && docs.length > 0 && docs.every((d) => d && typeof d === 'object' && !Array.isArray(d))
      ? Array.from(new Set(docs.flatMap((d) => Object.keys(d as Record<string, unknown>))))
      : [];

  return (
    <div className="space-y-3">
      {!output.ok && (
        <div className="border-2 border-accent bg-err-bg px-4 py-3.5 shadow-print-sm">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-accent">
                Execution Error
              </p>
              <p className="font-mono text-[13px] text-err-ink break-words">{output.error}</p>
              {output.hint && (
                <p className="pt-1 text-sm text-err-ink/85">{output.hint}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {hasDocs && output.ok && (
        <div className="overflow-hidden border-2 border-border-heavy bg-card shadow-print-sm">
          <div className="flex items-center justify-between gap-3 border-b border-border-soft bg-sage px-3.5 py-2">
            <div className="flex items-center gap-2 font-mono text-[0.72rem] font-semibold uppercase text-ink tabular-nums">
              <span>
                {docs.length} {docs.length === 1 ? 'document' : 'documents'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{output.durationMs} ms</span>
            </div>

            {docKeys.length > 0 && (
              <div className="inline-flex border border-border-heavy bg-bg p-0.5">
                <button
                  type="button"
                  onClick={() => setDocMode('json')}
                  className={`px-2 py-0.5 font-mono text-[11px] font-bold uppercase transition-colors ${
                    docMode === 'json' ? 'bg-accent text-accent-ink' : 'text-ink-dim'
                  }`}
                >
                  JSON
                </button>
                <button
                  type="button"
                  onClick={() => setDocMode('table')}
                  className={`px-2 py-0.5 font-mono text-[11px] font-bold uppercase transition-colors ${
                    docMode === 'table' ? 'bg-accent text-accent-ink' : 'text-ink-dim'
                  }`}
                >
                  Table
                </button>
              </div>
            )}
          </div>

          {docs.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-ink-dim">No documents matched.</p>
          ) : docMode === 'table' && docKeys.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border-heavy bg-panel">
                    {docKeys.map((k) => (
                      <th key={k} className="px-3.5 py-2 font-mono text-[12px] font-bold text-ink whitespace-nowrap">
                        {k}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-soft">
                  {docs.map((d, idx) => {
                    const rec = d as Record<string, unknown>;
                    return (
                      <tr key={idx} className="hover:bg-bg">
                        {docKeys.map((k) => {
                          const v = rec[k];
                          return (
                            <td key={k} className="px-3.5 py-2 font-mono text-[12.5px] text-ink whitespace-nowrap tabular-nums">
                              {v === undefined ? (
                                <span className="italic text-ink-faint">—</span>
                              ) : typeof v === 'object' && v !== null ? (
                                JSON.stringify(v)
                              ) : (
                                String(v)
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <pre className="max-h-[420px] overflow-auto p-4 font-mono text-[12.5px] leading-relaxed text-ink">
              {JSON.stringify(docs.length === 1 ? docs[0] : docs, null, 2)}
            </pre>
          )}
        </div>
      )}

      {(output.stdout.length > 0 || (!hasDocs && output.ok)) && (
        <div className="overflow-hidden border-2 border-border-heavy bg-card shadow-print-sm">
          <div className="flex items-center justify-between gap-2 border-b border-border-soft bg-sage px-3.5 py-2 font-mono text-[0.72rem] font-semibold uppercase text-ink tabular-nums">
            <span>Console Output</span>
            <span>{output.durationMs} ms</span>
          </div>
          {output.stdout.length === 0 ? (
            <p className="px-4 py-6 text-sm text-ink-dim">
              Finished with no printed output. Use print() or console.log() to inspect values.
            </p>
          ) : (
            <pre className="overflow-x-auto whitespace-pre-wrap p-4 font-mono text-[13px] leading-relaxed text-ink">
              {output.stdout.join('\n')}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
