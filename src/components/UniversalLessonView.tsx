import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FolderOpen,
  HelpCircle,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { TRACK_LESSONS, getTrackMeta } from '../data/tracks';
import type { RunOutput, TrackId, TrackLesson } from '../lib/types';
import { runPython } from '../lib/pythonEngine';
import { INITIAL_VIRTUAL_FILES, runJavaScript, runNodeJs } from '../lib/jsNodeEngine';
import { createBookshopCollections, runNoSql } from '../lib/nosqlEngine';
import { CodeEditor, type CodeEditorHandle } from './CodeEditor';
import { ConsoleOutput } from './ConsoleOutput';

interface UniversalLessonViewProps {
  track: Exclude<TrackId, 'sql'>;
  activeLessonId: string;
  completedIds: string[];
  onSelectLesson: (id: string) => void;
  onMarkComplete: (id: string) => void;
  onOpenVisualizer: () => void;
  onResetTrackProgress: (lessonIds: string[]) => void;
}

export function UniversalLessonView({
  track,
  activeLessonId,
  completedIds,
  onSelectLesson,
  onMarkComplete,
  onOpenVisualizer,
  onResetTrackProgress,
}: UniversalLessonViewProps) {
  const lessons = TRACK_LESSONS[track];
  const meta = getTrackMeta(track);
  const lesson: TrackLesson = lessons.find((l) => l.id === activeLessonId) || lessons[0];
  const lessonIndex = lessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = lessonIndex > 0 ? lessons[lessonIndex - 1] : null;
  const nextLesson = lessonIndex < lessons.length - 1 ? lessons[lessonIndex + 1] : null;
  const isCompleted = completedIds.includes(lesson.id);

  const chapters = useMemo(
    () =>
      Array.from(
        new Map(lessons.map((l) => [l.chapter, { title: l.chapter, order: l.chapterOrder }])).values()
      ).sort((a, b) => a.order - b.order),
    [lessons]
  );

  const trackCompletedCount = lessons.filter((l) => completedIds.includes(l.id)).length;
  const completionPct = Math.round((trackCompletedCount / lessons.length) * 100);

  const [code, setCode] = useState(lesson.starterCode);
  const [output, setOutput] = useState<RunOutput | null>(null);
  const [feedback, setFeedback] = useState<{ passed: boolean; message: string } | null>(null);
  const [hintCount, setHintCount] = useState(0);
  const [showContext, setShowContext] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const editorRef = useRef<CodeEditorHandle>(null);

  useEffect(() => {
    setCode(lesson.starterCode);
    setOutput(null);
    setFeedback(null);
    setHintCount(0);
  }, [lesson.id, lesson.starterCode]);

  const executeCode = async (src: string): Promise<RunOutput> => {
    if (track === 'python') return runPython(src);
    if (track === 'javascript') return runJavaScript(src);
    if (track === 'nodejs') return runNodeJs(src, { ...INITIAL_VIRTUAL_FILES });
    return runNoSql(src, createBookshopCollections());
  };

  const handleRun = async (override?: string) => {
    setFeedback(null);
    const res = await executeCode(override ?? code);
    setOutput(res);
  };

  const handleCheck = async () => {
    const res = await executeCode(code);
    setOutput(res);
    const result = lesson.check.evaluate(res, { code });
    setFeedback(result);
    if (result.passed) onMarkComplete(lesson.id);
  };

  const handleTryExample = async (exampleCode: string) => {
    setCode(exampleCode);
    setFeedback(null);
    const res = await executeCode(exampleCode);
    setOutput(res);
    editorRef.current?.focus();
  };

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col lg:flex-row">
      {/* Left Curriculum Sidebar */}
      <aside className="w-full shrink-0 border-b-2 border-border-heavy bg-card lg:w-[272px] lg:border-b-0 lg:border-r-2">
        <div className="flex items-center justify-between border-b border-border-soft bg-sage px-4 py-3.5 lg:block lg:px-5 lg:py-4">
          <div className="min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-display text-sm font-bold uppercase tracking-[0.04em] text-ink">
                {meta.name}
              </h2>
              <span className="font-mono text-[11px] font-bold text-ink tabular-nums">
                {trackCompletedCount} / {lessons.length}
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
          aria-label={`${meta.name} Lessons`}
          className={`${
            mobileMenuOpen ? 'block' : 'hidden'
          } max-h-[60vh] overflow-y-auto px-3 py-4 lg:block lg:max-h-[calc(100vh-195px)] lg:pb-6`}
        >
          {chapters.map((chapter) => {
            const chapterLessons = lessons.filter((l) => l.chapter === chapter.title);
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

          {trackCompletedCount > 0 && (
            <div className="mt-6 border-t border-border-soft px-2 pt-3">
              {confirmReset ? (
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className="text-ink-dim">Clear {meta.shortName}?</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onResetTrackProgress(lessons.map((l) => l.id));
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
                  Reset {meta.shortName} progress
                </button>
              )}
            </div>
          )}
        </nav>
      </aside>

      {/* Main Split Workbench */}
      <div className="grid flex-1 grid-cols-1 xl:grid-cols-[minmax(0,44%)_minmax(0,56%)]">
        <article className="border-b-2 border-border-heavy bg-card px-5 py-6 sm:px-8 sm:py-8 xl:border-b-0 xl:border-r-2">
          <div className="mx-auto max-w-[56ch]">
            <p className="font-mono text-[0.72rem] font-semibold uppercase tracking-[0.06em] text-accent">
              <span>{meta.name}</span>
              <span aria-hidden="true" className="mx-1.5 text-ink-faint">·</span>
              <span className="text-ink-dim">Chapter {lesson.chapterOrder}: {lesson.chapter}</span>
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
                      onClick={() => void handleTryExample(ex.code)}
                      className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-accent hover:underline whitespace-nowrap shrink-0"
                    >
                      <Play className="h-3 w-3" />
                      Run example
                    </button>
                  </div>
                  <pre className="overflow-x-auto px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed text-ink">
                    {ex.code}
                  </pre>
                  <p className="border-t border-border-soft bg-card px-3.5 py-2 text-xs text-ink-dim">
                    {ex.note}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex items-center justify-between gap-4 border border-border-heavy bg-panel px-4 py-3">
              <p className="text-xs leading-relaxed text-ink">
                Want to see step-by-step how {meta.shortName} executes code?
              </p>
              <button
                type="button"
                onClick={onOpenVisualizer}
                className="font-mono text-[11px] font-bold uppercase text-accent underline underline-offset-2 whitespace-nowrap shrink-0"
              >
                Visualizer
              </button>
            </div>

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
                  onClick={() => {
                    setCode(lesson.check.solutionCode);
                    setFeedback(null);
                    editorRef.current?.focus();
                  }}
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

        <section className="flex flex-col bg-bg px-5 py-6 sm:px-7 sm:py-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-[0.06em] text-ink">
                {meta.name} Editor
              </span>
              <span aria-hidden="true" className="text-ink-faint">·</span>
              <span className="font-mono text-[11px] text-ink-dim">Ctrl/Cmd + Enter</span>
            </div>

            <div className="flex items-center gap-2">
              {(track === 'nosql' || track === 'nodejs') && (
                <button
                  type="button"
                  onClick={() => setShowContext((v) => !v)}
                  className={`inline-flex items-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase transition-colors whitespace-nowrap shrink-0 ${
                    showContext
                      ? 'border-border-heavy bg-accent text-accent-ink'
                      : 'border-border-heavy bg-card text-ink hover:bg-panel'
                  }`}
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  {track === 'nosql' ? 'Collections' : 'Files'}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setCode(lesson.starterCode);
                  setOutput(null);
                  setFeedback(null);
                }}
                className="inline-flex items-center gap-1.5 border border-border-heavy bg-card px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase text-ink hover:bg-panel transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>
          </div>

          {showContext && track === 'nosql' && (
            <div className="mb-4 border-2 border-border-heavy bg-card p-3.5 text-xs shadow-print-sm">
              <p className="mb-2 font-mono font-bold uppercase text-ink">Bookshop Collections</p>
              <div className="space-y-1.5 font-mono text-ink-dim">
                <p><span className="font-bold text-accent">books</span> (10) · _id, title, author.name, author.country, genre, price, pages, inStock, tags[]</p>
                <p><span className="font-bold text-accent">customers</span> (5) · _id, name, city, tier, joinedYear, favorites[]</p>
                <p><span className="font-bold text-accent">orders</span> (6) · _id, customer, city, status, total, items[].genre, items[].qty</p>
              </div>
            </div>
          )}

          {showContext && track === 'nodejs' && (
            <div className="mb-4 border-2 border-border-heavy bg-card p-3.5 text-xs shadow-print-sm">
              <p className="mb-2 font-mono font-bold uppercase text-ink">Virtual Workspace (/app)</p>
              <div className="space-y-1 font-mono text-ink-dim">
                {Object.keys(INITIAL_VIRTUAL_FILES).map((fp) => (
                  <button
                    key={fp}
                    type="button"
                    onClick={() => editorRef.current?.insertAtCursor(`"${fp}"`)}
                    className="block px-1 py-0.5 hover:bg-panel hover:text-accent"
                  >
                    {fp}
                  </button>
                ))}
              </div>
            </div>
          )}

          <CodeEditor
            ref={editorRef}
            value={code}
            onChange={setCode}
            onRun={() => void handleRun()}
            language={meta.language}
            minHeight={196}
            ariaLabel={`${meta.name} editor for lesson ${lesson.number}`}
          />

          <div className="mt-3.5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleCheck()}
              className="inline-flex items-center gap-2 border border-border-heavy bg-accent px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.06em] text-accent-ink shadow-print-sm hover:bg-accent-hover transition-colors whitespace-nowrap shrink-0"
            >
              <CheckCircle2 className="h-4 w-4" />
              Check Answer
            </button>

            <button
              type="button"
              onClick={() => void handleRun()}
              className="inline-flex items-center gap-2 border border-border-heavy bg-ink px-4 py-2 font-mono text-xs font-bold uppercase tracking-[0.06em] text-bg shadow-print-sm hover:bg-ink-hover transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" />
              Run Code
            </button>
          </div>

          {feedback && (
            <div
              className={`mt-4 border-2 px-4 py-3.5 shadow-print-sm ${
                feedback.passed
                  ? 'border-ok bg-panel text-ink'
                  : 'border-accent bg-err-bg text-err-ink'
              }`}
              role="status"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  {feedback.passed ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ok-text" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  )}
                  <div className="space-y-1 text-sm">
                    <p className="font-mono text-xs font-bold uppercase tracking-[0.06em]">
                      {feedback.passed ? 'Correct' : 'Not quite yet'}
                    </p>
                    <p className="leading-relaxed">{feedback.message}</p>
                    {feedback.passed && (
                      <p className="pt-1 text-xs text-ok-text">
                        Key takeaway: {lesson.keyTakeaway}
                      </p>
                    )}
                  </div>
                </div>

                {feedback.passed && nextLesson && (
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
              Output
            </h3>
            <ConsoleOutput
              output={output}
              emptyPrompt={`Run your ${meta.shortName} code or click Check Answer to inspect live output.`}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
