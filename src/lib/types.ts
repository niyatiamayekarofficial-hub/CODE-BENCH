export type TrackId = 'sql' | 'nosql' | 'python' | 'javascript' | 'nodejs';

export type CodeLanguage = 'sql' | 'nosql' | 'python' | 'javascript';

export interface TrackMeta {
  id: TrackId;
  name: string;
  shortName: string;
  language: CodeLanguage;
  tagline: string;
  summary: string;
  runtimeLabel: string;
  lessonCount: number;
  chapterCount: number;
  highlights: string[];
}

export interface TrackConcept {
  heading: string;
  body: string;
}

export interface TrackExample {
  label: string;
  code: string;
  note: string;
}

export interface RunOutput {
  ok: boolean;
  stdout: string[];
  error?: string;
  hint?: string;
  durationMs: number;
  /** Structured JSON or document array output (NoSQL / object prints) */
  documents?: unknown[];
  /** Node.js virtual HTTP server metadata when createServer was called */
  httpRoutesAvailable?: boolean;
  /** Optional mutated virtual files snapshot for Node.js */
  virtualFiles?: Record<string, string>;
}

export interface TrackLessonCheck {
  solutionCode: string;
  evaluate: (run: RunOutput, context?: { code: string; rawData?: unknown }) => {
    passed: boolean;
    message: string;
  };
}

export interface TrackLesson {
  id: string;
  track: Exclude<TrackId, 'sql'>;
  number: string;
  chapter: string;
  chapterOrder: number;
  title: string;
  duration: string;
  summary: string;
  concepts: TrackConcept[];
  examples: TrackExample[];
  challenge: string;
  starterCode: string;
  hints: string[];
  keyTakeaway: string;
  check: TrackLessonCheck;
}

export interface TrackReferenceItem {
  id: string;
  track: TrackId;
  category: string;
  title: string;
  syntax: string;
  description: string;
  example: string;
}

export interface TrackVizStep {
  label: string;
  sublabel: string;
  highlightLines: number[]; // 1-indexed lines in code
  explanation: string;
  stateSummary: { key: string; value: string }[];
  outputPreview: string;
}

export interface TrackVizScenario {
  id: string;
  track: Exclude<TrackId, 'sql'>;
  title: string;
  question: string;
  code: string;
  steps: TrackVizStep[];
}
