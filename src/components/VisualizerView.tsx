import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { VISUALIZER_SCENARIOS } from '../data/visualizerScenarios';
import { createSeededDatabase, runQuery, type QueryResult } from '../lib/sqlEngine';
import { ResultTable } from './ResultTable';

interface VisualizerViewProps {
  onOpenInSandbox: (sql: string) => void;
}

export function VisualizerView({ onOpenInSandbox }: VisualizerViewProps) {
  const [scenarioId, setScenarioId] = useState(VISUALIZER_SCENARIOS[0].id);
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [stepResults, setStepResults] = useState<QueryResult[]>([]);
  const [loading, setLoading] = useState(true);

  const scenario = useMemo(
    () => VISUALIZER_SCENARIOS.find((s) => s.id === scenarioId) || VISUALIZER_SCENARIOS[0],
    [scenarioId]
  );

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setStepIdx(0);
    setIsPlaying(false);

    createSeededDatabase().then((db) => {
      try {
        const computed = scenario.steps.map((step) => runQuery(db, step.previewSql));
        if (!cancelled) {
          setStepResults(computed);
          setLoading(false);
        }
      } finally {
        db.close();
      }
    });

    return () => {
      cancelled = true;
    };
  }, [scenario]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => {
        if (prev >= scenario.steps.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isPlaying, scenario.steps.length]);

  const activeStep = scenario.steps[stepIdx];
  const activeResult = stepResults[stepIdx] ?? null;
  const maxRows = useMemo(
    () => Math.max(1, ...stepResults.map((r) => r.values.length)),
    [stepResults]
  );

  const handleTogglePlay = () => {
    if (stepIdx >= scenario.steps.length - 1 && !isPlaying) {
      setStepIdx(0);
    }
    setIsPlaying((p) => !p);
  };

  return (
    <div className="mx-auto w-full max-w-[1360px] px-5 py-8 sm:px-10">
      <div className="flex flex-col justify-between gap-5 border-b-2 border-border-heavy pb-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h1 className="font-display text-[28px] font-bold tracking-tight text-ink sm:text-[32px]">
            How SQL Actually Runs
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-dim">
            You write <span className="font-mono font-semibold text-accent">SELECT</span> first, but SQL executes <span className="font-mono font-semibold text-accent">FROM</span> first. Step through each phase to watch the real table transform.
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 border border-border-heavy bg-panel p-1">
          {VISUALIZER_SCENARIOS.map((item) => {
            const active = item.id === scenario.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScenarioId(item.id)}
                className={`px-3 py-1.5 font-mono text-[11px] font-bold uppercase transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border border-border-heavy bg-accent text-accent-ink'
                    : 'border border-transparent text-ink-dim hover:text-ink'
                }`}
              >
                {item.title}
              </button>
            );
          })}
        </div>
      </div>

      <section className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold text-ink">{scenario.question}</p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx((i) => Math.max(0, i - 1));
              }}
              disabled={stepIdx === 0}
              aria-label="Previous step"
              className="inline-flex h-9 w-9 items-center justify-center border border-border-heavy bg-card text-ink hover:bg-panel disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleTogglePlay}
              className="inline-flex h-9 items-center gap-1.5 border border-border-heavy bg-accent px-3.5 font-mono text-xs font-bold uppercase text-accent-ink shadow-print-sm hover:bg-accent-hover whitespace-nowrap shrink-0"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              {isPlaying ? 'Pause' : 'Play'}
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx((i) => Math.min(scenario.steps.length - 1, i + 1));
              }}
              disabled={stepIdx >= scenario.steps.length - 1}
              aria-label="Next step"
              className="inline-flex h-9 w-9 items-center justify-center border border-border-heavy bg-card text-ink hover:bg-panel disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx(0);
              }}
              aria-label="Reset simulation"
              className="inline-flex h-9 items-center gap-1.5 border border-border-heavy bg-card px-3 font-mono text-xs font-bold uppercase text-ink hover:bg-panel whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {scenario.steps.map((step, idx) => {
            const active = idx === stepIdx;
            const past = idx < stepIdx;
            const rowCount = stepResults[idx]?.values.length ?? 0;
            const barWidth = Math.max(8, Math.round((rowCount / maxRows) * 100));

            return (
              <button
                key={step.phase}
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  setStepIdx(idx);
                }}
                className={`flex flex-col border-2 p-3 text-left transition-colors ${
                  active
                    ? 'border-border-heavy bg-panel shadow-print-sm'
                    : past
                    ? 'border-border-heavy bg-card'
                    : 'border-border-soft bg-card/70 hover:border-border-heavy'
                }`}
              >
                <span
                  className={`font-mono text-[10.5px] font-bold uppercase tabular-nums ${
                    active ? 'text-accent' : 'text-ink-faint'
                  }`}
                >
                  Step {idx + 1}
                </span>
                <span className="mt-0.5 font-mono text-xs font-bold text-ink">
                  {step.phase}
                </span>
                <div className="mt-2.5 h-[6px] w-full border border-border-heavy bg-bg">
                  <div
                    className={`h-full transition-[width] duration-200 ${
                      active ? 'bg-accent' : past ? 'bg-ink' : 'bg-sage'
                    }`}
                    style={{ width: loading ? '0%' : `${barWidth}%` }}
                  />
                </div>
                <span className="mt-1.5 font-mono text-[11px] text-ink-dim tabular-nums">
                  {loading ? '—' : `${rowCount} ${rowCount === 1 ? 'row' : 'rows'}`}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,38%)_minmax(0,62%)] items-start">
        <div className="space-y-4">
          <div className="border-2 border-border-heavy bg-card p-5 shadow-print-sm">
            <p className="font-mono text-xs text-ink-dim tabular-nums">
              PHASE {stepIdx + 1} OF {scenario.steps.length} ·{' '}
              <span className="font-bold text-accent">{activeStep.phase}</span>
            </p>
            <h2 className="mt-1.5 font-mono text-sm font-bold text-ink break-words">
              {activeStep.clauseSnippet}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-dim">
              {activeStep.explanation}
            </p>
            <p className="mt-3 border-t border-border-soft pt-2.5 font-mono text-xs font-medium text-ink">
              {activeStep.focusNote}
            </p>
          </div>

          <div className="overflow-hidden border-2 border-border-heavy bg-card shadow-print-sm">
            <div className="flex items-center justify-between gap-2 border-b border-border-soft bg-sage px-4 py-2.5">
              <span className="font-mono text-[11px] font-bold uppercase text-ink">
                Written query order
              </span>
              <button
                type="button"
                onClick={() => onOpenInSandbox(scenario.fullSql)}
                className="font-mono text-[11px] font-bold uppercase text-accent underline underline-offset-2 whitespace-nowrap"
              >
                Open in Sandbox
              </button>
            </div>
            <div className="space-y-0.5 p-3 font-mono text-[12.5px] leading-relaxed">
              {scenario.fullSql.split('\n').map((line, i) => {
                const upper = line.trim().toUpperCase();
                const isActiveLine =
                  (activeStep.phase === 'SELECT' &&
                    (upper.startsWith('SELECT') || line.startsWith('       '))) ||
                  (activeStep.phase === 'FROM' && upper.startsWith('FROM')) ||
                  (activeStep.phase === 'JOIN' && upper.startsWith('JOIN')) ||
                  (activeStep.phase === 'WHERE' && upper.startsWith('WHERE')) ||
                  (activeStep.phase === 'GROUP BY' && upper.startsWith('GROUP BY')) ||
                  (activeStep.phase === 'HAVING' && upper.startsWith('HAVING')) ||
                  (activeStep.phase === 'ORDER BY' && upper.startsWith('ORDER BY')) ||
                  (activeStep.phase === 'LIMIT' && upper.startsWith('LIMIT'));

                return (
                  <div
                    key={i}
                    className={`px-2 py-0.5 whitespace-pre overflow-x-auto transition-colors duration-150 ${
                      isActiveLine
                        ? 'bg-panel font-bold text-ink'
                        : 'text-ink-dim'
                    }`}
                  >
                    {line}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="font-mono text-[11px] font-bold uppercase tracking-[0.06em] text-ink-dim">
              Table state after {activeStep.phase}
            </h3>
            {activeResult && activeResult.ok && (
              <span className="font-mono text-xs text-ink-dim tabular-nums">
                {activeResult.values.length} rows × {activeResult.columns.length} cols
              </span>
            )}
          </div>
          <ResultTable
            result={loading ? null : activeResult}
            emptyPrompt="Computing intermediate SQLite table..."
            filename={`${scenario.id}-${activeStep.phase.toLowerCase()}.csv`}
            compact
          />
        </div>
      </div>
    </div>
  );
}
