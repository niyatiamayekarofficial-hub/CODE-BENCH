import {
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_SANDBOX_DRAFTS } from '../data/tracks';
import type { TrackId } from './types';
import type { LearningProgress, ThemeId } from './progress';
import { db, handleFirestoreError, OperationType } from './firebase';

const COLLECTION = 'userProgress';
const VALID_TRACKS: readonly TrackId[] = ['sql', 'nosql', 'python', 'javascript', 'nodejs'];
const VALID_THEMES: readonly ThemeId[] = ['v6', 'v7'];
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const MAX_COMPLETED = 100;
const MAX_LESSON_ID_LEN = 64;
const MAX_DRAFT_LEN = 10000;

const DEFAULT_LAST_LESSONS: Record<TrackId, string> = {
  sql: 'first-query',
  nosql: 'nosql-documents',
  python: 'py-print-vars',
  javascript: 'js-vars',
  nodejs: 'node-runtime',
};

function sanitizeLessonId(val: unknown, fallback: string): string {
  if (
    typeof val === 'string' &&
    val.length >= 1 &&
    val.length <= MAX_LESSON_ID_LEN &&
    ID_PATTERN.test(val)
  ) {
    return val;
  }
  return fallback;
}

function sanitizeDraft(val: unknown, fallback: string): string {
  const base = typeof val === 'string' ? val : fallback;
  return base.length > MAX_DRAFT_LEN ? base.slice(0, MAX_DRAFT_LEN) : base;
}

function sanitizeTrackId(val: unknown): TrackId {
  return VALID_TRACKS.includes(val as TrackId) ? (val as TrackId) : 'sql';
}

function sanitizeThemeId(val: unknown): ThemeId {
  return VALID_THEMES.includes(val as ThemeId) ? (val as ThemeId) : 'v6';
}

export function sanitizeProgress(input: Partial<LearningProgress>): LearningProgress {
  const completedRaw = Array.isArray(input.completedLessonIds) ? input.completedLessonIds : [];
  const completedSet = new Set<string>();
  for (const item of completedRaw) {
    if (
      typeof item === 'string' &&
      item.length >= 1 &&
      item.length <= MAX_LESSON_ID_LEN &&
      ID_PATTERN.test(item)
    ) {
      completedSet.add(item);
      if (completedSet.size >= MAX_COMPLETED) break;
    }
  }

  const lastLessonByTrack: Record<TrackId, string> = {
    sql: sanitizeLessonId(input.lastLessonByTrack?.sql, DEFAULT_LAST_LESSONS.sql),
    nosql: sanitizeLessonId(input.lastLessonByTrack?.nosql, DEFAULT_LAST_LESSONS.nosql),
    python: sanitizeLessonId(input.lastLessonByTrack?.python, DEFAULT_LAST_LESSONS.python),
    javascript: sanitizeLessonId(
      input.lastLessonByTrack?.javascript,
      DEFAULT_LAST_LESSONS.javascript
    ),
    nodejs: sanitizeLessonId(input.lastLessonByTrack?.nodejs, DEFAULT_LAST_LESSONS.nodejs),
  };

  const sandboxDrafts: Record<TrackId, string> = {
    sql: sanitizeDraft(input.sandboxDrafts?.sql, DEFAULT_SANDBOX_DRAFTS.sql),
    nosql: sanitizeDraft(input.sandboxDrafts?.nosql, DEFAULT_SANDBOX_DRAFTS.nosql),
    python: sanitizeDraft(input.sandboxDrafts?.python, DEFAULT_SANDBOX_DRAFTS.python),
    javascript: sanitizeDraft(input.sandboxDrafts?.javascript, DEFAULT_SANDBOX_DRAFTS.javascript),
    nodejs: sanitizeDraft(input.sandboxDrafts?.nodejs, DEFAULT_SANDBOX_DRAFTS.nodejs),
  };

  return {
    activeTrack: sanitizeTrackId(input.activeTrack),
    theme: sanitizeThemeId(input.theme),
    completedLessonIds: Array.from(completedSet),
    lastLessonByTrack,
    sandboxDrafts,
  };
}

/** Merge local and cloud progress without dropping completed lessons from either device. */
export function mergeProgress(local: LearningProgress, cloud: LearningProgress): LearningProgress {
  const mergedCompleted = Array.from(
    new Set([...cloud.completedLessonIds, ...local.completedLessonIds])
  ).slice(0, MAX_COMPLETED);

  return sanitizeProgress({
    activeTrack: cloud.activeTrack,
    theme: cloud.theme,
    completedLessonIds: mergedCompleted,
    lastLessonByTrack: cloud.lastLessonByTrack,
    sandboxDrafts: cloud.sandboxDrafts,
  });
}

export function stableProgressHash(progress: LearningProgress): string {
  const s = sanitizeProgress(progress);
  return JSON.stringify({
    activeTrack: s.activeTrack,
    theme: s.theme,
    completedLessonIds: [...s.completedLessonIds].sort(),
    lastLessonByTrack: s.lastLessonByTrack,
    sandboxDrafts: s.sandboxDrafts,
  });
}

export function subscribeUserProgress(
  uid: string,
  onSnapshotData: (cloud: LearningProgress | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `${COLLECTION}/${uid}`;
  const ref = doc(db, COLLECTION, uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onSnapshotData(null);
        return;
      }
      const data = snap.data() as Partial<LearningProgress>;
      onSnapshotData(sanitizeProgress(data));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveCloudProgress(
  uid: string,
  progress: LearningProgress,
  docExists: boolean
): Promise<void> {
  const path = `${COLLECTION}/${uid}`;
  const ref = doc(db, COLLECTION, uid);
  const clean = sanitizeProgress(progress);

  if (!docExists) {
    try {
      await setDoc(ref, {
        ownerId: uid,
        activeTrack: clean.activeTrack,
        theme: clean.theme,
        completedLessonIds: clean.completedLessonIds,
        lastLessonByTrack: clean.lastLessonByTrack,
        sandboxDrafts: clean.sandboxDrafts,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  try {
    await updateDoc(ref, {
      activeTrack: clean.activeTrack,
      theme: clean.theme,
      completedLessonIds: clean.completedLessonIds,
      lastLessonByTrack: clean.lastLessonByTrack,
      sandboxDrafts: clean.sandboxDrafts,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
