import { ArrowRight } from 'lucide-react';
import { TRACKS, getTrackLessonIds } from '../data/tracks';
import type { TrackId } from '../lib/types';

interface CoursesViewProps {
  completedIds: string[];
  signedIn?: boolean;
  onStartTrack: (track: TrackId) => void;
  onOpenSandbox: (track: TrackId) => void;
}

export function CoursesView({
  completedIds,
  signedIn = false,
  onStartTrack,
  onOpenSandbox,
}: CoursesViewProps) {
  const totalLessons = TRACKS.reduce((sum, t) => sum + t.lessonCount, 0);
  const totalCompleted = TRACKS.reduce(
    (sum, t) => sum + getTrackLessonIds(t.id).filter((id) => completedIds.includes(id)).length,
    0
  );
  const overallPct = Math.round((totalCompleted / Math.max(1, totalLessons)) * 100);

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-10 px-5 py-10 sm:gap-12 sm:px-10 sm:py-12">
      {/* Variation 6 Framed 2-Column Hero Banner */}
      <section className="grid grid-cols-1 border-2 border-border-heavy bg-panel shadow-print lg:grid-cols-[1fr_360px]">
        <div className="border-b-2 border-border-heavy p-7 sm:p-12 lg:border-b-0 lg:border-r-2">
          <p className="mb-5 font-mono text-[0.75rem] font-bold uppercase tracking-[0.12em] text-accent">
            5 interactive tracks · {totalLessons} hands-on lessons · Runs locally in your browser
          </p>
          <h1 className="font-display text-[clamp(2.1rem,3.8vw,3.4rem)] font-bold leading-[1.06] tracking-[-0.01em] text-ink">
            Learn databases and backend programming from scratch
          </h1>
          <p className="mt-6 max-w-[60ch] text-[1.02rem] leading-[1.6] text-ink-dim">
            Short, clear concepts paired with real in-browser runtimes, step-by-step execution visualizers, and instant feedback — no installs or external servers required.
          </p>
        </div>

        <div className="flex flex-col justify-between bg-card p-7 sm:px-9 sm:py-12">
          <div>
            <div className="flex justify-between gap-2 border-b border-border-soft pb-2 font-mono text-[0.8rem] font-bold text-ink tabular-nums">
              <span>OVERALL PROGRESS</span>
              <span>
                {totalCompleted} / {totalLessons} LESSONS
              </span>
            </div>
            <div className="mt-4 h-[14px] w-full border border-border-heavy bg-panel p-[2px]">
              <div
                className="h-full bg-accent transition-[width] duration-200"
                style={{ width: `${overallPct}%` }}
              />
            </div>
          </div>

          <p className="mt-8 font-mono text-[0.7rem] uppercase leading-[1.45] text-ink-faint">
            {signedIn
              ? 'Synced automatically across your signed-in devices.'
              : 'Saved on this device. Sign in to sync anywhere.'}
          </p>
        </div>
      </section>

      {/* Variation 6 Track Tiles Grid */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {TRACKS.map((track) => {
          const ids = getTrackLessonIds(track.id);
          const doneCount = ids.filter((id) => completedIds.includes(id)).length;
          const pct = Math.round((doneCount / track.lessonCount) * 100);
          const inProgress = doneCount > 0 && doneCount < track.lessonCount;
          const isFirst = track.id === 'sql';
          const useBurgundy = inProgress || (totalCompleted === 0 && isFirst);

          const ctaLabel =
            doneCount === 0
              ? `Start ${track.shortName}`
              : doneCount >= track.lessonCount
              ? `Review ${track.shortName}`
              : `Continue ${track.shortName}`;

          return (
            <article
              key={track.id}
              className="flex flex-col border-2 border-border-heavy bg-card shadow-print"
            >
              <div className="flex items-center justify-between gap-2 border-b border-border-soft bg-sage px-6 py-4 font-mono text-[0.7rem] font-semibold uppercase tracking-[0.04em] text-ink tabular-nums">
                <span className="truncate">{track.runtimeLabel}</span>
                <span className="shrink-0">
                  {track.lessonCount} LESSONS · {track.chapterCount} CH
                </span>
              </div>

              <div className="flex flex-1 flex-col px-6 py-7">
                <h2 className="font-display text-[1.75rem] font-bold tracking-[0.02em] text-ink">
                  {track.name}
                </h2>
                <p className="mb-3.5 mt-1 font-mono text-[0.73rem] font-semibold uppercase tracking-[0.03em] text-accent">
                  {track.tagline}
                </p>
                <p className="mb-6 text-[0.9rem] leading-[1.6] text-ink-dim">
                  {track.summary}
                </p>

                <ul className="mt-auto space-y-2 border-t border-border-soft pt-4">
                  {track.highlights.map((h) => (
                    <li
                      key={h}
                      className="relative pl-3.5 font-mono text-[0.74rem] text-ink-dim"
                    >
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-[0.42rem] h-[5px] w-[5px] bg-accent"
                      />
                      {h}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="border-t-2 border-border-heavy bg-bg px-6 py-5">
                <div className="mb-2 flex justify-between font-mono text-[0.7rem] font-bold text-ink tabular-nums">
                  <span>
                    {doneCount} / {track.lessonCount} completed
                  </span>
                  <span>{pct}%</span>
                </div>
                <div className="mb-4 h-[6px] w-full border border-border-heavy bg-panel">
                  <div
                    className="h-full bg-accent transition-[width] duration-200"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onStartTrack(track.id)}
                    className={`inline-flex items-center gap-2 border px-4 py-2 font-mono text-[0.74rem] font-bold uppercase tracking-[0.05em] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink ${
                      useBurgundy
                        ? 'border-accent bg-accent text-accent-ink hover:bg-accent-hover'
                        : 'border-border-heavy bg-ink text-bg hover:bg-ink-hover'
                    }`}
                  >
                    {ctaLabel}
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.5} />
                  </button>

                  <button
                    type="button"
                    onClick={() => onOpenSandbox(track.id)}
                    className="font-mono text-[0.73rem] font-medium text-ink-dim underline underline-offset-[3px] hover:text-ink whitespace-nowrap shrink-0"
                  >
                    Open Sandbox
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
