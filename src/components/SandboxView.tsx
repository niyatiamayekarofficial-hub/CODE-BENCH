import { useEffect, useRef, useState } from 'react';
import type { Database } from 'sql.js';
import { Clock, GitFork, Play, RotateCcw } from 'lucide-react';
import type { TableSchema } from '../data/seedSql';
import {
  createSeededDatabase,
  inspectSchema,
  runQuery,
  type QueryResult,
} from '../lib/sqlEngine';
import { SqlEditor, type SqlEditorHandle } from './SqlEditor';
import { ResultTable } from './ResultTable';
import { SchemaExplorer } from './SchemaExplorer';
import { ErDiagram } from './ErDiagram';

interface SandboxViewProps {
  draftSql: string;
  onDraftChange: (sql: string) => void;
  onSchemaChange?: (schema: TableSchema[]) => void;
}

const STARTER_SNIPPETS = [
  {
    label: 'Books & authors',
    sql: `SELECT b.title, a.name AS author, b.genre, b.price\nFROM books b\nJOIN authors a ON b.author_id = a.id\nORDER BY b.published_year DESC;`,
  },
  {
    label: 'Customer spend',
    sql: `SELECT c.name, c.city,\n       COUNT(o.id) AS orders,\n       ROUND(SUM(b.price * o.quantity), 2) AS total_spent\nFROM customers c\nLEFT JOIN orders o ON c.id = o.customer_id AND o.status = 'completed'\nLEFT JOIN books b ON o.book_id = b.id\nGROUP BY c.id, c.name, c.city\nORDER BY total_spent DESC;`,
  },
  {
    label: 'Genre breakdown',
    sql: `SELECT genre,\n       COUNT(*) AS titles,\n       ROUND(AVG(price), 2) AS avg_price,\n       ROUND(AVG(pages), 0) AS avg_pages\nFROM books\nGROUP BY genre\nORDER BY titles DESC;`,
  },
  {
    label: 'Create table',
    sql: `CREATE TABLE notes (\n  id INTEGER PRIMARY KEY,\n  topic TEXT NOT NULL,\n  summary TEXT\n);\n\nINSERT INTO notes (id, topic, summary) VALUES\n  (1, 'HAVING', 'Filters groups after GROUP BY.');\n\nSELECT * FROM notes;`,
  },
];

export function SandboxView({ draftSql, onDraftChange, onSchemaChange }: SandboxViewProps) {
  const [schema, setSchema] = useState<TableSchema[]>([]);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [showEr, setShowEr] = useState(false);
  const [history, setHistory] = useState<{ sql: string; ok: boolean; rows: number }[]>([]);
  const [confirmReset, setConfirmReset] = useState(false);
  const [ready, setReady] = useState(false);

  const dbRef = useRef<Database | null>(null);
  const editorRef = useRef<SqlEditorHandle>(null);

  const initDb = async () => {
    const db = await createSeededDatabase();
    dbRef.current?.close();
    dbRef.current = db;
    const nextSchema = inspectSchema(db);
    setSchema(nextSchema);
    onSchemaChange?.(nextSchema);
    setReady(true);
    return db;
  };

  useEffect(() => {
    let cancelled = false;
    createSeededDatabase().then((db) => {
      if (cancelled) {
        db.close();
        return;
      }
      dbRef.current?.close();
      dbRef.current = db;
      const nextSchema = inspectSchema(db);
      setSchema(nextSchema);
      onSchemaChange?.(nextSchema);
      setReady(true);
      setResult(runQuery(db, draftSql));
    });

    return () => {
      cancelled = true;
      dbRef.current?.close();
      dbRef.current = null;
    };
    // Run only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const execute = async (sqlToRun?: string) => {
    const query = sqlToRun ?? draftSql;
    const db = dbRef.current ?? (await initDb());
    const res = runQuery(db, query);
    setResult(res);

    const updatedSchema = inspectSchema(db);
    setSchema(updatedSchema);
    onSchemaChange?.(updatedSchema);

    setHistory((prev) => {
      const trimmed = query.trim();
      const filtered = prev.filter((item) => item.sql !== trimmed);
      return [{ sql: trimmed, ok: res.ok, rows: res.values.length }, ...filtered].slice(0, 8);
    });
  };

  const handleResetDb = async () => {
    await initDb();
    setConfirmReset(false);
    setResult({
      ok: true,
      columns: [],
      values: [],
      rowsAffected: 0,
      durationMs: 0.1,
      message: 'Bookshop database restored to its original tables and rows.',
    });
  };

  const handlePreviewTable = (tableName: string) => {
    const query = `SELECT * FROM ${tableName};`;
    onDraftChange(query);
    void execute(query);
  };

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
      <aside className="w-full shrink-0 border-b-2 border-border-heavy bg-card p-5 lg:w-[300px] lg:border-b-0 lg:border-r-2">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-bold uppercase tracking-[0.04em] text-ink">
            Database Schema
          </h2>
          {confirmReset ? (
            <div className="flex items-center gap-2 font-mono text-[11px]">
              <button
                type="button"
                onClick={() => void handleResetDb()}
                className="font-bold text-accent hover:underline"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-ink-dim hover:text-ink"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold uppercase text-ink-dim hover:text-accent whitespace-nowrap"
            >
              <RotateCcw className="h-3 w-3" />
              Reset DB
            </button>
          )}
        </div>

        <p className="mb-3 text-xs leading-relaxed text-ink-dim">
          Northwind Bookshop SQLite database running locally in your browser. Click any column to insert it.
        </p>

        <SchemaExplorer
          schema={schema}
          defaultExpanded={['authors', 'books', 'customers', 'orders']}
          onInsertToken={(col) => editorRef.current?.insertAtCursor(col)}
          onPreviewTable={handlePreviewTable}
        />

        {history.length > 0 && (
          <div className="mt-6 border-t border-border-soft pt-5">
            <h3 className="mb-2.5 flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-dim">
              <Clock className="h-3.5 w-3.5" />
              Recent Queries
            </h3>
            <ul className="space-y-1.5">
              {history.map((item, idx) => (
                <li key={`${idx}-${item.sql.slice(0, 20)}`}>
                  <button
                    type="button"
                    onClick={() => {
                      onDraftChange(item.sql);
                      void execute(item.sql);
                    }}
                    className="w-full border border-border-soft bg-bg px-2.5 py-1.5 text-left hover:border-border-heavy transition-colors"
                  >
                    <p className="truncate font-mono text-[11.5px] text-ink">
                      {item.sql.replace(/\s+/g, ' ')}
                    </p>
                    <p className="mt-0.5 font-mono text-[10.5px] text-ink-dim tabular-nums">
                      {item.ok ? `${item.rows} rows` : 'Error'}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      <section className="flex-1 bg-bg px-5 py-6 sm:px-8 sm:py-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-[26px] font-bold tracking-tight text-ink">
              SQL Sandbox
            </h1>
            <p className="mt-1 text-sm text-ink-dim">
              Experiment freely with queries, joins, or creating your own tables.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowEr((v) => !v)}
            className={`inline-flex items-center gap-1.5 border px-3.5 py-2 font-mono text-xs font-bold uppercase transition-colors whitespace-nowrap shrink-0 ${
              showEr
                ? 'border-border-heavy bg-accent text-accent-ink'
                : 'border-border-heavy bg-card text-ink hover:bg-panel'
            }`}
          >
            <GitFork className="h-3.5 w-3.5" />
            {showEr ? 'Hide ER Diagram' : 'ER Diagram'}
          </button>
        </div>

        {showEr && (
          <div className="mt-5">
            <ErDiagram onSelectTable={handlePreviewTable} />
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="font-mono text-[11px] font-bold uppercase text-ink-dim">
            Examples:
          </span>
          {STARTER_SNIPPETS.map((snippet) => (
            <button
              key={snippet.label}
              type="button"
              onClick={() => {
                onDraftChange(snippet.sql);
                editorRef.current?.focus();
              }}
              className="border border-border-heavy bg-card px-2.5 py-1 font-mono text-[11px] font-semibold text-ink hover:bg-panel transition-colors whitespace-nowrap shrink-0"
            >
              {snippet.label}
            </button>
          ))}
        </div>

        <div className="mt-3">
          <SqlEditor
            ref={editorRef}
            value={draftSql}
            onChange={onDraftChange}
            onRun={() => void execute()}
            minHeight={210}
            ariaLabel="Sandbox SQL query editor"
          />
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void execute()}
            disabled={!ready}
            className="inline-flex items-center gap-2 border border-border-heavy bg-accent px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.06em] text-accent-ink shadow-print-sm hover:bg-accent-hover disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5" />
            Run Query
          </button>
          <span className="font-mono text-[11px] text-ink-dim">Shortcut: Ctrl / Cmd + Enter</span>
        </div>

        <div className="mt-6">
          <h2 className="mb-2 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-ink-dim">
            Output
          </h2>
          <ResultTable
            result={result}
            filename="sandbox-results.csv"
            emptyPrompt="Click Run Query to execute your SQL statement."
          />
        </div>
      </section>
    </div>
  );
}
