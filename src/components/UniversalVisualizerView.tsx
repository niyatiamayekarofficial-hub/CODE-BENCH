import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import { TRACK_VIZ, getTrackMeta } from '../data/tracks';
import type { TrackId } from '../lib/types';

interface UniversalVisualizerViewProps {
  track: Exclude<TrackId, 'sql'>;
  onOpenInSandbox: (code: string) => void;
}

export function UniversalVisualizerView({
  track,
  onOpenInSandbox,
}: UniversalVisualizerViewProps) {
  const scenarios = TRACK_VIZ[track];
  const meta = getTrackMeta(track);
  const scenario = scenarios[0];

  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setStepIdx(0);
    setIsPlaying(false);
  }, [track]);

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
    }, 2200);
    return () => window.clearInterval(timer);
  }, [isPlaying, scenario.steps.length]);

  const activeStep = scenario.steps[stepIdx];

  return (
    <div className="mx-auto w-full max-w-[1360px] px-5 py-8 sm:px-10">
      <div className="flex flex-col justify-between gap-5 border-b-2 border-border-heavy pb-6 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <h1 className="font-display text-[28px] font-bold tracking-tight text-ink sm:text-[32px]">
            {scenario.title}
          </h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-dim">
            {scenario.question}
          </p>
        </div>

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
            onClick={() => {
              if (stepIdx >= scenario.steps.length - 1 && !isPlaying) setStepIdx(0);
              setIsPlaying((p) => !p);
            }}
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
            className="inline-flex h-9 items-center gap-1.5 border border-border-heavy bg-card px-3 font-mono text-xs font-bold uppercase text-ink hover:bg-panel whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {scenario.steps.map((step, idx) => {
          const active = idx === stepIdx;
          return (
            <button
              key={step.label}
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setStepIdx(idx);
              }}
              className={`border-2 p-3 text-left transition-colors ${
                active
                  ? 'border-border-heavy bg-panel shadow-print-sm'
                  : 'border-border-soft bg-card hover:border-border-heavy'
              }`}
            >
              <span className={`font-mono text-[10.5px] font-bold uppercase tabular-nums ${active ? 'text-accent' : 'text-ink-faint'}`}>
                Step {idx + 1}
              </span>
              <p className="mt-0.5 font-mono text-xs font-bold text-ink">
                {step.label}
              </p>
              <p className="mt-1 text-[11px] text-ink-dim">{step.sublabel}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,54%)_minmax(0,46%)] items-start">
        <div className="overflow-hidden border-2 border-border-heavy bg-card shadow-print-sm">
          <div className="flex items-center justify-between gap-2 border-b border-border-soft bg-sage px-4 py-2.5">
            <span className="font-mono text-[11px] font-bold uppercase text-ink">
              {meta.name} Code
            </span>
            <button
              type="button"
              onClick={() => onOpenInSandbox(scenario.code)}
              className="font-mono text-[11px] font-bold uppercase text-accent underline underline-offset-2 whitespace-nowrap"
            >
              Open in Sandbox
            </button>
          </div>
          <div className="space-y-0.5 p-3.5 font-mono text-[13px] leading-relaxed">
            {scenario.code.split('\n').map((line, i) => {
              const lineNum = i + 1;
              const active = activeStep.highlightLines.includes(lineNum);
              return (
                <div
                  key={lineNum}
                  className={`flex gap-3 px-2 py-0.5 overflow-x-auto transition-colors duration-150 ${
                    active ? 'bg-panel font-bold text-ink' : 'text-ink-dim'
                  }`}
                >
                  <span className="w-5 shrink-0 select-none text-right text-ink-faint tabular-nums">
                    {lineNum}
                  </span>
                  <span className="whitespace-pre">{line}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <div className="border-2 border-border-heavy bg-card p-5 shadow-print-sm">
            <p className="font-mono text-xs text-ink-dim tabular-nums">
              STEP {stepIdx + 1} OF {scenario.steps.length} ·{' '}
              <span className="font-bold text-accent">{activeStep.label}</span>
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink">
              {activeStep.explanation}
            </p>

            <dl className="mt-4 divide-y divide-border-soft border-t border-border-soft pt-2">
              {activeStep.stateSummary.map((row) => (
                <div key={row.key} className="flex items-baseline justify-between gap-4 py-2 text-xs">
                  <dt className="font-mono text-ink-dim">{row.key}</dt>
                  <dd className="text-right font-mono font-bold text-ink break-words">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="overflow-hidden border-2 border-border-heavy bg-card shadow-print-sm">
            <div className="border-b border-border-soft bg-sage px-4 py-2 font-mono text-[11px] font-bold uppercase text-ink">
              Output / Stage Snapshot
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap p-4 font-mono text-[12.5px] leading-relaxed text-ink">
              {activeStep.outputPreview}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
