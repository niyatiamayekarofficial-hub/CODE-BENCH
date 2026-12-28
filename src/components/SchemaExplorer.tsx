import { useState } from 'react';
import { ChevronDown, ChevronRight, Play } from 'lucide-react';
import type { TableSchema } from '../data/seedSql';

interface SchemaExplorerProps {
  schema: TableSchema[];
  onInsertToken?: (token: string) => void;
  onPreviewTable?: (tableName: string) => void;
  defaultExpanded?: string[];
}

export function SchemaExplorer({
  schema,
  onInsertToken,
  onPreviewTable,
  defaultExpanded = ['books', 'authors'],
}: SchemaExplorerProps) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set(defaultExpanded));

  const toggleTable = (name: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  return (
    <div className="divide-y divide-border-heavy border-2 border-border-heavy bg-card shadow-print-sm">
      {schema.map((table) => {
        const isOpen = expanded.has(table.name);
        return (
          <div key={table.name}>
            <div className="flex items-center justify-between gap-2 bg-panel/60 px-3 py-2.5 hover:bg-panel transition-colors">
              <button
                type="button"
                onClick={() => toggleTable(table.name)}
                className="flex min-w-0 flex-1 items-center gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                {isOpen ? (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink" />
                )}
                <span className="truncate font-mono text-[13px] font-bold text-ink">
                  {table.name}
                </span>
                <span className="font-mono text-[11px] text-ink-dim tabular-nums shrink-0">
                  {table.rowCount}
                </span>
              </button>

              {onPreviewTable && (
                <button
                  type="button"
                  onClick={() => onPreviewTable(table.name)}
                  title={`Preview ${table.name}`}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 font-mono text-[11px] font-bold uppercase text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent whitespace-nowrap shrink-0"
                >
                  <Play className="h-3 w-3" />
                  View
                </button>
              )}
            </div>

            {isOpen && (
              <div className="border-t border-border-soft bg-card px-3 py-2">
                <ul className="space-y-1">
                  {table.columns.map((col) => (
                    <li key={col.name} className="flex items-center justify-between gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => onInsertToken?.(col.name)}
                        disabled={!onInsertToken}
                        className={`flex min-w-0 items-center gap-1.5 px-1 py-0.5 text-left font-mono transition-colors ${
                          onInsertToken
                            ? 'text-ink hover:bg-panel hover:text-accent cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent'
                            : 'text-ink cursor-default'
                        }`}
                        title={onInsertToken ? `Insert ${col.name}` : col.name}
                      >
                        <span className="truncate">{col.name}</span>
                      </button>

                      <span className="shrink-0 font-mono text-[10.5px] text-ink-faint">
                        {col.isPk ? 'PK · ' : col.isFk ? 'FK · ' : ''}
                        {col.type}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
