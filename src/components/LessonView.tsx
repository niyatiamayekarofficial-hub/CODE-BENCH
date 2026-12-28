import { useEffect, useRef, useState } from 'react';
import type { Database } from 'sql.js';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Database as DbIcon,
  HelpCircle,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { CHAPTERS, LESSONS, type Lesson } from '../data/lessons';
import type { TableSchema } from '../data/seedSql';
import {
  createSeededDatabase,
  gradeLessonQuery,
  runQuery,
  type GradeResult,
  type QueryResult,
} from '../lib/sqlEngine';
import { SqlEditor, type SqlEditorHandle } from './SqlEditor';
import { ResultTable } from './ResultTable';
import { SchemaExplorer } from './SchemaExplorer';

interface LessonViewProps {
  activeLessonId: string;
  completedIds: string[];
  schema: TableSchema[];
  onSelectLesson: (id: string) => void;
  onMarkComplete: (id: string) => void;
  onOpenVisualizer: () => void;
  onResetProgress: () => void;
}

export function LessonView({
  activeLessonId,
  completedIds,
  schema,
  onSelectLesson,
  onMarkComplete,
  onOpenVisualizer,
  onResetProgress,
}: LessonViewProps) {
  const lesson: Lesson = LESSONS.find((l) => l.id === activeLessonId) || LESSONS[0];
  const lessonIndex = LESSONS.findIndex((l) => l.id === lesson.id);
  const prevLesson = lessonIndex > 0 ? LESSONS[lessonIndex - 1] : null;
  const nextLesson = lessonIndex < LESSONS.length - 1 ? LESSONS[lessonIndex + 1] : null;
  const isCompleted = completedIds.includes(lesson.id);

  const [sql, setSql] = useState(lesson.starterSql);
  const [result, setResult] = useState<QueryResult | null>(null);
  const [grade, setGrade] = useState<GradeResult | null>(null);
  const [hintCount, setHintCount] = useState(0);
  const [showSchema, setShowSchema] = useState(false);
  const [isChecking, setIsChecking] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const editorRef = useRef<SqlEditorHandle>(null);
  const dbRef = useRef<Database | null>(null);

  useEffect(() => {
    setSql(lesson.starterSql);
    setResult(null);
    setGrade(null);
    setHintCount(0);

    let cancelled = false;
    createSeededDatabase().then((db) => {
      if (cancelled) {
        db.close();
        return;
      }
      dbRef.current?.close();
      dbRef.current = db;
    });

    return () => {
      cancelled = true;
    };
  }, [lesson.id, lesson.starterSql]);

  useEffect(() => {
    return () => {
      dbRef.current?.close();
      dbRef.current = null;
    };
  }, []);

  const handleRun = async (sqlOverride?: string) => {
    const queryToRun = sqlOverride ?? sql;
    setGrade(null);
    if (lesson.check.kind === 'mutation') {
      const fresh = await createSeededDatabase();
      try {
        setResult(runQuery(fresh, queryToRun));
      } finally {
        fresh.close();
      }
      return;
    }

    if (!dbRef.current) {
      dbRef.current = await createSeededDatabase();
    }
    setResult(runQuery(dbRef.current, queryToRun));
  };

  const handleCheck = async () => {
    setIsChecking(true);
    try {
      const graded = await gradeLessonQuery(sql, lesson.check);
      setGrade(graded);
      setResult(graded.queryResult);
      if (graded.passed) {
        onMarkComplete(lesson.id);
      }
    } finally {
      setIsChecking(false);
    }
  };

  const handleTryExample = async (exampleSql: string) => {
    setSql(exampleSql);
    await handleRun(exampleSql);
    editorRef.current?.focus();
  };

  const handleResetStarter = () => {
    setSql(lesson.starterSql);
    setResult(null);
    setGrade(null);
    editorRef.current?.focus();
  };

  const handleRevealSolution = () => {
    setSql(lesson.check.solutionSql);
    setGrade(null);
    editorRef.current?.focus();
  };

  const completionPct = Math.round((completedIds.length / LESSONS.length) * 100);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
      {/* Left Curriculum Sidebar */}
      <aside className="w-full shrink-0 border-b-2 border-border-heavy bg-card lg:w-[272px] lg:border-b-0 lg:border-r-2">
        <div className="flex items-center justify-between border-b border-border-soft bg-sage px-4 py-3.5 lg:block lg:px-5 lg:py-4">
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-sm font-bold tracking-[0.04em] text-ink uppercase">
                SQL Curriculum
              </h2>
              <span className="font-mono text-[11px] font-bold text-ink tabular-nums">
                {completedIds.length} / {LESSONS.length}
              </span>
            </div>
            <div className="mt-2 h-[8px] w-full border border-border-heavy bg-panel">
              <div
                className="h-full bg-accent transition-[width] duration-200"
                style={{ width: `${completionPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="ml-4 border border-border-heavy bg-card px-3 py-1 font-mono text-[11px] font-bold uppercase text-ink lg:hidden whitespace-nowrap shrink-0"
          >
            {mobileMenuOpen ? 'Hide' : 'Lessons'}
          </button>
        </div>

        <nav
          aria-label="SQL Lessons"
          className={`${
            mobileMenuOpen ? 'block' : 'hidden'
          } max-h-[60vh] overflow-y-auto px-3 py-4 lg:block lg:max-h-[calc(100vh-195px)] lg:pb-6`}
        >
          {CHAPTERS.map((chapter) => {
            const chapterLessons = LESSONS.filter((l) => l.chapter === chapter.title);
            return (
              <div key={chapter.title} className="mb-5 last:mb-0">
                <p className="mb-1.5 px-2 font-mono text-[10.5px] font-bold uppercase tracking-[0.08em] text-ink-faint">
                  {chapter.order}. {chapter.title}
                </p>
                <ul className="space-y-0.5">
                  {chapterLessons.map((item) => {
                    const active = item.id === lesson.id;
                    const done = completedIds.includes(item.id);
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectLesson(item.id);
                            setMobileMenuOpen(false);
                          }}
                          className={`flex w-full items-center gap-2.5 px-2.5 py-2 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                            active
                              ? 'border border-border-heavy bg-panel font-semibold text-ink'
                              : 'border border-transparent text-ink-dim hover:bg-bg hover:text-ink'
                          }`}
                        >
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center font-mono text-[10px] font-bold tabular-nums ${
                              done
                                ? 'bg-ok text-ok-ink'
                                : active
                                ? 'border border-accent text-accent'
                                : 'text-ink-faint'
                            }`}
                          >
                            {done ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : item.number}
                          </span>
                          <span className="truncate">{item.title}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            );
          })}

          {completedIds.length > 0 && (
            <div className="mt-6 border-t border-border-soft px-2 pt-3">
              {confirmReset ? (
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-ink-dim">Clear progress?</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetProgress();
                        setConfirmReset(false);
                      }}
                      className="font-bold text-accent hover:underline"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="text-ink-dim hover:text-ink"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="font-mono text-[11px] uppercase text-ink-faint hover:text-accent transition-colors"
                >
                  Reset progress
                </button>
              )}
            </div>
          )}
        </nav>
      </aside>

      {/* Main Split Workbench */}
      <div className="grid flex-1 grid-cols-1 xl:grid-cols-[minmax(0,44%)_minmax(0,56%)]">
        {/* Concept & Challenge Pane */}
        <article className="border-b-2 border-border-heavy bg-card px-5 py-6 sm:px-8 sm:py-8 xl:border-b-0 xl:border-r-2">
          <div className="mx-auto max-w-[56ch]">
            <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.06em] text-accent">
              <span>Chapter {lesson.chapterOrder}: {lesson.chapter}</span>
              <span aria-hidden="true" className="mx-1.5 text-ink-faint">·</span>
              <span className="text-ink-dim">Lesson {lesson.number} of {LESSONS.length}</span>
              <span aria-hidden="true" className="mx-1.5 text-ink-faint">·</span>
              <span className="text-ink-dim">{lesson.duration}</span>
              {isCompleted && (
                <>
                  <span aria-hidden="true" className="mx-1.5 text-ink-faint">·</span>
                  <span className="text-ok-text">Completed</span>
                </>
              )}
            </p>

            <h1 className="mt-2.5 font-display text-[28px] font-bold leading-tight tracking-tight text-ink sm:text-[32px]">
              {lesson.title}
            </h1>
            <p className="mt-2.5 text-[15px] leading-relaxed text-ink-dim">
              {lesson.summary}
            </p>

            <div className="mt-7 space-y-5">
              {lesson.concepts.map((c) => (
                <section key={c.heading}>
                  <h2 className="font-display text-[17px] font-bold text-ink">
                    {c.heading}
                  </h2>
                  <p className="mt-1.5 text-[14.5px] leading-[1.65] text-ink-dim">
                    {c.body}
                  </p>
                </section>
              ))}
            </div>

            <div className="mt-7 space-y-3.5 border-t border-border-soft pt-6">
              <h2 className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-ink">
                Try an example
              </h2>
              {lesson.examples.map((ex) => (
                <div
                  key={ex.label}
                  className="overflow-hidden border-2 border-border-heavy bg-bg shadow-print-sm"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-border-soft bg-panel px-3.5 py-2">
                    <span className="font-mono text-[11.5px] font-bold text-ink">{ex.label}</span>
                    <button
                      type="button"
                      onClick={() => handleTryExample(ex.sql)}
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-accent hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent whitespace-nowrap shrink-0"
                    >
                      <Play className="h-3 w-3" />
                      Run example
                    </button>
                  </div>
                  <pre className="overflow-x-auto px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed text-ink">
                    {ex.sql}
                  </pre>
                  <p className="border-t border-border-soft bg-card px-3.5 py-2 text-xs text-ink-dim">
                    {ex.note}
                  </p>
                </div>
              ))}
            </div>

            {(lesson.id === 'having' || lesson.id === 'multi-table-reports') && (
              <div className="mt-6 flex items-center justify-between gap-4 border border-border-heavy bg-panel px-4 py-3">
                <p className="text-xs leading-relaxed text-ink">
                  Confused about why SQL runs <span className="font-mono font-semibold">WHERE</span> before <span className="font-mono font-semibold">GROUP BY</span> and <span className="font-mono font-semibold">HAVING</span>?
                </p>
                <button
                  type="button"
                  onClick={onOpenVisualizer}
                  className="font-mono text-[11px] font-bold uppercase text-accent underline underline-offset-2 whitespace-nowrap shrink-0"
                >
                  Visualizer
                </button>
              </div>
            )}

            <div className="mt-7 border-t border-border-soft pt-6">
              <p className="font-mono text-[11.5px] font-bold uppercase tracking-[0.08em] text-accent">
                Your challenge
              </p>
              <p className="mt-1.5 text-[15px] font-medium leading-relaxed text-ink">
                {lesson.challenge}
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                {hintCount < lesson.hints.length && (
                  <button
                    type="button"
                    onClick={() => setHintCount((h) => h + 1)}
                    className="inline-flex items-center gap-1.5 font-mono text-[11.5px] font-semibold text-ink-dim hover:text-ink"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                    Show hint ({hintCount + 1} of {lesson.hints.length})
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleRevealSolution}
                  className="font-mono text-[11.5px] font-medium text-ink-faint underline underline-offset-2 hover:text-accent"
                >
                  Load solution
                </button>
              </div>

              {hintCount > 0 && (
                <ul className="mt-3 space-y-1.5 border border-border-heavy bg-warn-bg px-3.5 py-3 text-xs leading-relaxed text-warn-ink">
                  {lesson.hints.slice(0, hintCount).map((hint, idx) => (
                    <li key={idx}>
                      <span className="font-mono font-bold uppercase">Hint {idx + 1}:</span> {hint}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-8 flex items-center justify-between gap-4 border-t border-border-soft pt-5">
              {prevLesson ? (
                <button
                  type="button"
                  onClick={() => onSelectLesson(prevLesson.id)}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-ink-dim hover:text-ink whitespace-nowrap"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Previous
                </button>
              ) : (
                <span />
              )}

              {nextLesson ? (
                <button
                  type="button"
                  onClick={() => onSelectLesson(nextLesson.id)}
                  className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-ink hover:text-accent whitespace-nowrap"
                >
                  Next: {nextLesson.title}
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <span className="font-mono text-xs font-bold uppercase text-ok-text">
                  Final lesson
                </span>
              )}
            </div>
          </div>
        </article>

        {/* Live SQL Workbench Pane */}
        <section className="flex flex-col bg-bg px-5 py-6 sm:px-7 sm:py-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-ink">
                SQL Editor
              </span>
              <span aria-hidden="true" className="text-ink-faint">·</span>
              <span className="font-mono text-[11px] text-ink-dim">Ctrl/Cmd + Enter</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSchema((s) => !s)}
                className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase transition-colors whitespace-nowrap shrink-0 ${
                  showSchema
                    ? 'border-border-heavy bg-accent text-accent-ink'
                    : 'border-border-heavy bg-card text-ink hover:bg-panel'
                }`}
              >
                <DbIcon className="h-3.5 w-3.5" />
                {showSchema ? 'Hide Schema' : 'Schema'}
              </button>

              <button
                type="button"
                onClick={handleResetStarter}
                className="inline-flex items-center gap-1.5 border border-border-heavy bg-card px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase text-ink hover:bg-panel transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>

          {showSchema && (
            <div className="mb-4">
              <SchemaExplorer
                schema={schema}
                defaultExpanded={['books', 'authors']}
                onInsertToken={(col) => editorRef.current?.insertAtCursor(col)}
                onPreviewTable={(tbl) => {
                  const preview = `SELECT * FROM ${tbl};`;
                  setSql(preview);
                  void handleRun(preview);
                }}
              />
              <p className="mt-1.5 text-xs text-ink-dim">
                Click any column name above to insert it at your cursor.
              </p>
            </div>
          )}

          <SqlEditor
            ref={editorRef}
            value={sql}
            onChange={setSql}
            onRun={() => void handleRun()}
            minHeight={184}
            ariaLabel={`SQL editor for lesson ${lesson.number}: ${lesson.title}`}
          />

          <div className="mt-3.5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCheck}
              disabled={isChecking}
              className="inline-flex items-center gap-2 border border-border-heavy bg-accent px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.06em] text-accent-ink shadow-print-sm hover:bg-accent-hover disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="h-4 w-4" />
              {isChecking ? 'Checking...' : 'Check Answer'}
            </button>

            <button
              type="button"
              onClick={() => void handleRun()}
              className="inline-flex items-center gap-2 border border-border-heavy bg-ink px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.06em] text-bg shadow-print-sm hover:bg-ink-hover transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" />
              Run Query
            </button>
          </div>

          {grade && (
            <div
              className={`mt-4 border-2 px-4 py-3.5 shadow-print-sm ${
                grade.passed
                  ? 'border-ok bg-panel text-ink'
                  : 'border-accent bg-err-bg text-err-ink'
              }`}
              role="status"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  {grade.passed ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ok-text" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  )}
                  <div className="space-y-1 text-sm">
                    <p className="font-mono text-xs font-bold uppercase tracking-[0.06em]">
                      {grade.passed ? 'Correct' : 'Not quite yet'}
                    </p>
                    <p className="leading-relaxed">{grade.feedback}</p>
                    {grade.passed && (
                      <p className="pt-1 text-xs text-ok-text">
                        Key takeaway: {lesson.keyTakeaway}
                      </p>
                    )}
                  </div>
                </div>

                {grade.passed && nextLesson && (
                  <button
                    type="button"
                    onClick={() => onSelectLesson(nextLesson.id)}
                    className="inline-flex items-center gap-1.5 border border-border-heavy bg-ok px-3.5 py-2 font-mono text-xs font-bold uppercase text-ok-ink hover:bg-ok-hover transition-colors whitespace-nowrap shrink-0"
                  >
                    Next Lesson
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="mt-5 flex-1">
            <h3 className="mb-2 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-ink-dim">
              Results
            </h3>
            <ResultTable
              result={result}
              filename={`lesson-${lesson.number}-results.csv`}
              emptyPrompt="Run your query or check your answer to view the live SQLite table output."
            />
          </div>
        </section>
      </div>
    </div>
  );
}
