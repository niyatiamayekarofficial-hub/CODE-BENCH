import type { TrackId } from './types';
import { DEFAULT_SANDBOX_DRAFTS } from '../data/tracks';

export type ThemeId = 'v6' | 'v7';

export interface LearningProgress {
  activeTrack: TrackId;
  completedLessonIds: string[];
  lastLessonByTrack: Record<TrackId, string>;
  sandboxDrafts: Record<TrackId, string>;
  theme: ThemeId;
}

const STORAGE_KEY = 'querybench_progress_v2';
const LEGACY_KEY = 'querybench_progress_v1';

const DEFAULT_LAST_LESSONS: Record<TrackId, string> = {
  sql: 'first-query',
  nosql: 'nosql-documents',
  python: 'py-print-vars',
  javascript: 'js-vars',
  nodejs: 'node-runtime',
};

function defaultProgress(): LearningProgress {
  return {
    activeTrack: 'sql',
    completedLessonIds: [],
    lastLessonByTrack: { ...DEFAULT_LAST_LESSONS },
    sandboxDrafts: { ...DEFAULT_SANDBOX_DRAFTS },
    theme: 'v6',
  };
}

export function loadProgress(): LearningProgress {
  const base = defaultProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LearningProgress>;
      return {
        activeTrack: parsed.activeTrack && parsed.activeTrack in DEFAULT_LAST_LESSONS ? parsed.activeTrack : base.activeTrack,
        completedLessonIds: Array.isArray(parsed.completedLessonIds)
          ? parsed.completedLessonIds.filter((id): id is string => typeof id === 'string')
          : [],
        lastLessonByTrack: {
          ...base.lastLessonByTrack,
          ...(parsed.lastLessonByTrack || {}),
        },
        sandboxDrafts: {
          ...base.sandboxDrafts,
          ...(parsed.sandboxDrafts || {}),
        },
        theme: parsed.theme === 'v7' ? 'v7' : 'v6',
      };
    }

    // Seamlessly migrate existing SQL v1 progress
    const legacyRaw = window.localStorage.getItem(LEGACY_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as {
        completedLessonIds?: string[];
        lastLessonId?: string;
        sandboxDraft?: string;
      };
      return {
        ...base,
        completedLessonIds: Array.isArray(legacy.completedLessonIds) ? legacy.completedLessonIds : [],
        lastLessonByTrack: {
          ...base.lastLessonByTrack,
          sql: legacy.lastLessonId || base.lastLessonByTrack.sql,
        },
        sandboxDrafts: {
          ...base.sandboxDrafts,
          sql: legacy.sandboxDraft || base.sandboxDrafts.sql,
        },
      };
    }
  } catch {
    // Ignore storage errors
  }
  return base;
}

export function saveProgress(progress: LearningProgress): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private mode
  }
}
