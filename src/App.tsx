import { useCallback, useEffect, useRef, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { INITIAL_SCHEMA } from './data/seedSql';
import { TRACKS, getTrackLessonIds } from './data/tracks';
import { loadProgress, saveProgress, type LearningProgress, type ThemeId } from './lib/progress';
import { auth } from './lib/firebase';
import {
  mergeProgress,
  saveCloudProgress,
  stableProgressHash,
  subscribeUserProgress,
} from './lib/cloudProgress';
import type { TrackId } from './lib/types';
import { CoursesView } from './components/CoursesView';
import { LessonView } from './components/LessonView';
import { UniversalLessonView } from './components/UniversalLessonView';
import { VisualizerView } from './components/VisualizerView';
import { UniversalVisualizerView } from './components/UniversalVisualizerView';
import { SandboxView } from './components/SandboxView';
import { UniversalSandboxView } from './components/UniversalSandboxView';
import { ReferenceView } from './components/ReferenceView';
import { TrackSwitcher } from './components/TrackSwitcher';
import { AuthControls } from './components/AuthControls';
import { KnowledgeBytesView } from './components/KnowledgeBytesView';

type View = 'courses' | 'lessons' | 'visualizer' | 'sandbox' | 'bytes' | 'reference';

const NAV_ITEMS: { id: View; label: string }[] = [
  { id: 'courses', label: 'Courses' },
  { id: 'lessons', label: 'Lessons' },
  { id: 'visualizer', label: 'Visualizer' },
  { id: 'sandbox', label: 'Sandbox' },
  { id: 'bytes', label: 'Bytes' },
  { id: 'reference', label: 'Reference' },
];

export default function App() {
  const [view, setView] = useState<View>('courses');
  const [progress, setProgress] = useState<LearningProgress>(() => loadProgress());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudReady, setCloudReady] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const cloudDocExistsRef = useRef(false);
  const lastCloudHashRef = useRef<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    saveProgress(progress);
    document.documentElement.setAttribute('data-theme', progress.theme);
  }, [progress]);

  // Auth readiness gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setSyncError(null);
      if (!nextUser) {
        setCloudReady(false);
        cloudDocExistsRef.current = false;
        lastCloudHashRef.current = null;
      }
    });
    return unsub;
  }, []);

  // Single-document live sync (never writes inside onSnapshot)
  useEffect(() => {
    if (!authReady || !user) return;
    setCloudReady(false);
    let initialSnap = true;

    const unsub = subscribeUserProgress(
      user.uid,
      (cloud) => {
        setSyncError(null);
        if (!cloud) {
          cloudDocExistsRef.current = false;
          // Leave lastCloudHashRef null so the debounced save creates the user's cloud doc
          if (initialSnap) {
            initialSnap = false;
            setCloudReady(true);
          }
          return;
        }

        cloudDocExistsRef.current = true;
        const cloudHash = stableProgressHash(cloud);
        if (initialSnap) {
          initialSnap = false;
          const merged = mergeProgress(progressRef.current, cloud);
          const mergedHash = stableProgressHash(merged);
          // Mark cloudHash as synced; if local had extra completed lessons, mergedHash differs and triggers 1 debounced save
          lastCloudHashRef.current = cloudHash;
          if (mergedHash !== stableProgressHash(progressRef.current)) {
            setProgress(merged);
          }
          setCloudReady(true);
          return;
        }

        if (cloudHash !== lastCloudHashRef.current) {
          lastCloudHashRef.current = cloudHash;
          setProgress(cloud);
        }
      },
      (err) => {
        const msg = err.message.includes('Quota exceeded')
          ? 'Daily cloud quota reached. Changes stay saved locally until reset.'
          : 'Could not reach cloud sync. Changes are still saved in this browser.';
        setSyncError(msg);
      }
    );

    return () => {
      unsub();
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [authReady, user?.uid]);

  // Debounced cloud saves (never on keystroke; skips no-op writes)
  useEffect(() => {
    if (!authReady || !user || !cloudReady) return;
    const nextHash = stableProgressHash(progress);
    if (nextHash === lastCloudHashRef.current) return;

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    const uid = user.uid;
    const snapshot = progress;
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      const existed = cloudDocExistsRef.current;
      saveCloudProgress(uid, snapshot, existed)
        .then(() => {
          cloudDocExistsRef.current = true;
          lastCloudHashRef.current = nextHash;
          setSyncError(null);
        })
        .catch((err) => {
          const raw = err instanceof Error ? err.message : '';
          setSyncError(
            raw.includes('Quota exceeded')
              ? 'Daily cloud quota reached. Changes stay saved locally until reset.'
              : 'Could not save to cloud right now. Local copy is safe.'
          );
        });
    }, 1500);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [progress, authReady, user, cloudReady]);

  const toggleTheme = useCallback(() => {
    setProgress((prev) => {
      const next: ThemeId = prev.theme === 'v6' ? 'v7' : 'v6';
      return { ...prev, theme: next };
    });
  }, []);

  const activeTrack = progress.activeTrack;
  const totalLessons = TRACKS.reduce((sum, t) => sum + t.lessonCount, 0);

  const setTrack = useCallback((track: TrackId) => {
    setProgress((prev) => ({ ...prev, activeTrack: track }));
  }, []);

  const handleSelectLesson = useCallback((track: TrackId, lessonId: string) => {
    setProgress((prev) => ({
      ...prev,
      activeTrack: track,
      lastLessonByTrack: { ...prev.lastLessonByTrack, [track]: lessonId },
    }));
    setView('lessons');
  }, []);

  const handleMarkComplete = useCallback((lessonId: string) => {
    setProgress((prev) => {
      if (prev.completedLessonIds.includes(lessonId)) return prev;
      return {
        ...prev,
        completedLessonIds: [...prev.completedLessonIds, lessonId],
      };
    });
  }, []);

  const handleResetTrackProgress = useCallback((lessonIds: string[]) => {
    const removeSet = new Set(lessonIds);
    setProgress((prev) => ({
      ...prev,
      completedLessonIds: prev.completedLessonIds.filter((id) => !removeSet.has(id)),
    }));
  }, []);

  const handleDraftChange = useCallback((track: TrackId, code: string) => {
    setProgress((prev) => ({
      ...prev,
      sandboxDrafts: { ...prev.sandboxDrafts, [track]: code },
    }));
  }, []);

  const handleOpenInSandbox = useCallback((track: TrackId, code?: string) => {
    setProgress((prev) => ({
      ...prev,
      activeTrack: track,
      sandboxDrafts:
        code !== undefined
          ? { ...prev.sandboxDrafts, [track]: code }
          : prev.sandboxDrafts,
    }));
    setView('sandbox');
  }, []);

  const handlePrimaryAction = () => {
    const ids = getTrackLessonIds(activeTrack);
    const nextIncomplete = ids.find((id) => !progress.completedLessonIds.includes(id));
    if (nextIncomplete) {
      handleSelectLesson(activeTrack, nextIncomplete);
    } else {
      setView('lessons');
    }
  };

  const showToolbar = view === 'lessons' || view === 'visualizer' || view === 'sandbox';

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      {/* Top Bar: Notebook logo + Cinzel wordmark, Mono nav links, Theme toggle + Action */}
      <header className="sticky top-0 z-20 border-b-2 border-border-heavy bg-bg">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 sm:gap-8 px-4 sm:px-10">
          {/* Zone 1: Brand mark */}
          <button
            type="button"
            onClick={() => setView('courses')}
            className="flex items-center gap-3 font-display text-[1.1rem] sm:text-[1.35rem] font-black uppercase tracking-[0.05em] text-ink whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <span className="notebook-logo" aria-hidden="true" />
            CODE BENCH
          </button>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 lg:gap-9">
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`font-mono text-[0.75rem] font-semibold uppercase tracking-[0.08em] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    active
                      ? 'text-accent underline decoration-2 underline-offset-[6px]'
                      : 'text-ink-dim hover:text-ink'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Theme switch + account + primary action */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${progress.theme === 'v6' ? 'Dark Notebook (V7)' : 'Archival Sage (V6)'} theme`}
              title={progress.theme === 'v6' ? 'Switch to V7 Dark Notebook' : 'Switch to V6 Archival Sage'}
              className="inline-flex h-[38px] items-center gap-1.5 border border-border-heavy bg-card px-2.5 sm:px-3 font-mono text-[0.7rem] font-bold uppercase tracking-[0.06em] text-ink shadow-print-sm hover:bg-panel focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent transition-colors whitespace-nowrap shrink-0"
            >
              {progress.theme === 'v6' ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span className="hidden lg:inline">V7 Dark</span>
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span className="hidden lg:inline">V6 Sage</span>
                </>
              )}
            </button>

            <AuthControls user={user} authReady={authReady} syncError={syncError} />

            <button
              type="button"
              onClick={handlePrimaryAction}
              className="h-[38px] border border-border-heavy bg-accent px-3.5 sm:px-5 font-mono text-[0.72rem] sm:text-[0.75rem] font-bold uppercase tracking-[0.08em] text-accent-ink shadow-print-sm hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-bg transition-colors whitespace-nowrap shrink-0"
            >
              {progress.completedLessonIds.length === 0 ? 'Start' : 'Continue'}
            </button>
          </div>
        </div>

        {/* Compact mobile nav */}
        <nav
          aria-label="Mobile navigation"
          className="flex items-center gap-1 overflow-x-auto border-t border-border-soft bg-panel px-3 py-1.5 md:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setView(item.id)}
                className={`px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border border-border-heavy bg-card text-accent'
                    : 'text-ink-dim hover:text-ink'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Workspace Track Toolbar (outside header to keep strict 3-zone header) */}
      {showToolbar && (
        <div className="border-b border-border-soft bg-panel">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-2.5 sm:px-10">
            <TrackSwitcher activeTrack={activeTrack} onSelectTrack={setTrack} />
            <p className="hidden sm:block font-mono text-[0.7rem] font-medium uppercase tracking-[0.06em] text-ink-dim whitespace-nowrap">
              Runs locally in your browser
            </p>
          </div>
        </div>
      )}

      {/* Active Workspace View */}
      <main className="flex flex-1 flex-col">
        {view === 'courses' && (
          <CoursesView
            completedIds={progress.completedLessonIds}
            signedIn={Boolean(user)}
            onStartTrack={(t) => {
              setTrack(t);
              setView('lessons');
            }}
            onOpenSandbox={(t) => handleOpenInSandbox(t)}
          />
        )}

        {view === 'lessons' &&
          (activeTrack === 'sql' ? (
            <LessonView
              activeLessonId={progress.lastLessonByTrack.sql}
              completedIds={progress.completedLessonIds}
              schema={INITIAL_SCHEMA}
              onSelectLesson={(id) => handleSelectLesson('sql', id)}
              onMarkComplete={handleMarkComplete}
              onOpenVisualizer={() => setView('visualizer')}
              onResetProgress={() => handleResetTrackProgress(getTrackLessonIds('sql'))}
            />
          ) : (
            <UniversalLessonView
              track={activeTrack}
              activeLessonId={progress.lastLessonByTrack[activeTrack]}
              completedIds={progress.completedLessonIds}
              onSelectLesson={(id) => handleSelectLesson(activeTrack, id)}
              onMarkComplete={handleMarkComplete}
              onOpenVisualizer={() => setView('visualizer')}
              onResetTrackProgress={handleResetTrackProgress}
            />
          ))}

        {view === 'visualizer' &&
          (activeTrack === 'sql' ? (
            <VisualizerView onOpenInSandbox={(sql) => handleOpenInSandbox('sql', sql)} />
          ) : (
            <UniversalVisualizerView
              track={activeTrack}
              onOpenInSandbox={(code) => handleOpenInSandbox(activeTrack, code)}
            />
          ))}

        {view === 'sandbox' &&
          (activeTrack === 'sql' ? (
            <SandboxView
              draftSql={progress.sandboxDrafts.sql}
              onDraftChange={(sql) => handleDraftChange('sql', sql)}
            />
          ) : (
            <UniversalSandboxView
              track={activeTrack}
              draftCode={progress.sandboxDrafts[activeTrack]}
              onDraftChange={(code) => handleDraftChange(activeTrack, code)}
            />
          ))}

        {view === 'bytes' && <KnowledgeBytesView />}

        {view === 'reference' && (
          <ReferenceView
            activeTrack={activeTrack}
            onSelectTrack={setTrack}
            onTryInSandbox={(t, code) => handleOpenInSandbox(t, code)}
          />
        )}
      </main>

      {/* Quiet Archival Footer */}
      <footer className="border-t-2 border-border-heavy bg-sage px-5 py-5 sm:px-10">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 font-mono text-[0.72rem] font-medium uppercase tracking-[0.06em] text-ink">
          <span>CODE BENCH Workbook · Local Browser Runtime</span>
          <span>5 Tracks · {totalLessons} Lessons</span>
        </div>
      </footer>
    </div>
  );
}
