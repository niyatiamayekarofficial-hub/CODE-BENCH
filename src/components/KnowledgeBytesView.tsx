import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  FileCode2,
  Loader2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  buildModelAgnosticPrompt,
  DIFFICULTY_OPTIONS,
  formatKnowledgeBytesMarkdown,
  LANGUAGE_OPTIONS,
  SAMPLE_CODES,
  type ByteRange,
  type DifficultyLevel,
  type KnowledgeByte,
  type KnowledgeBytesDeck,
} from '../lib/knowledgeBytes';

const STORAGE_KEY = 'codebench_last_bytes_v1';
const BYTE_RANGES: ByteRange[] = ['4-6', '6-10', '10-14'];

function loadSavedDeck(): KnowledgeBytesDeck | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as KnowledgeBytesDeck;
    if (parsed && Array.isArray(parsed.bytes) && parsed.bytes.length > 0) {
      return parsed;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function saveDeck(deck: KnowledgeBytesDeck | null): void {
  try {
    if (!deck) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(deck));
    }
  } catch {
    // Ignore storage errors
  }
}

function parseByteRef(buildsOn: string): number | null {
  const match = buildsOn.match(/\bByte\s+(\d+)\b/i);
  return match ? Number(match[1]) : null;
}

function ByteCard({
  byte,
  language,
  onJumpToByte,
}: {
  byte: KnowledgeByte;
  language: string;
  onJumpToByte?: (num: number) => void;
}) {
  const [copiedCode, setCopiedCode] = useState(false);
  const refNum = parseByteRef(byte.buildsOn);

  const handleCopySnippet = async () => {
    try {
      await navigator.clipboard.writeText(byte.code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <article className="border-2 border-border-heavy bg-card shadow-print-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-border-heavy bg-sage px-5 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-6 min-w-[2.25rem] items-center justify-center border border-border-heavy bg-ink px-1.5 font-mono text-[0.7rem] font-bold text-bg tabular-nums">
            {String(byte.number).padStart(2, '0')}
          </span>
          <h3 className="font-display text-base sm:text-lg font-bold text-ink truncate">
            {byte.title}
          </h3>
        </div>

        <span className="font-mono text-[0.68rem] font-semibold uppercase tracking-[0.05em] text-ink">
          Builds on:{' '}
          {refNum && onJumpToByte ? (
            <button
              type="button"
              onClick={() => onJumpToByte(refNum)}
              className="underline decoration-2 underline-offset-2 text-accent hover:text-accent-hover"
            >
              {byte.buildsOn}
            </button>
          ) : (
            <span className="text-ink-dim">{byte.buildsOn}</span>
          )}
        </span>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        {/* 1. Plain language first */}
        <section>
          <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.08em] text-accent">
            In plain terms
          </p>
          <p className="mt-1.5 text-[0.95rem] leading-[1.6] text-ink">
            {byte.inPlainTerms}
          </p>
        </section>

        {/* 2. Relevant snippet only */}
        <section>
          <div className="flex items-center justify-between border border-b-0 border-border-heavy bg-panel px-3.5 py-1.5">
            <span className="font-mono text-[0.68rem] font-bold uppercase tracking-[0.06em] text-ink-dim">
              The code · {language || 'text'}
            </span>
            <button
              type="button"
              onClick={handleCopySnippet}
              className="inline-flex items-center gap-1 font-mono text-[0.68rem] font-semibold uppercase text-ink hover:text-accent transition-colors"
            >
              {copiedCode ? (
                <>
                  <Check className="h-3 w-3 text-ok-text" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </button>
          </div>
          <pre className="overflow-x-auto border border-border-heavy bg-bg p-4 font-mono text-[0.8rem] leading-[1.6] text-ink">
            <code>{byte.code}</code>
          </pre>
        </section>

        {/* 3. Mechanics + Intent */}
        <section>
          <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.08em] text-ink-dim">
            What&apos;s happening
          </p>
          <p className="mt-1.5 text-[0.9rem] leading-[1.65] text-ink-dim">
            {byte.whatsHappening}
          </p>
        </section>

        {/* 4. Why it matters */}
        <section className="border border-border-soft bg-panel px-4 py-3">
          <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.08em] text-ink">
            Why it matters
          </p>
          <p className="mt-1 text-[0.88rem] leading-[1.6] text-ink-dim">
            {byte.whyItMatters}
          </p>
        </section>
      </div>
    </article>
  );
}

export function KnowledgeBytesView() {
  const [code, setCode] = useState(SAMPLE_CODES[0].code);
  const [language, setLanguage] = useState(SAMPLE_CODES[0].language);
  const [context, setContext] = useState(SAMPLE_CODES[0].context);
  const [byteRange, setByteRange] = useState<ByteRange>('4-6');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('beginner');
  const [focus, setFocus] = useState('');

  const [deck, setDeck] = useState<KnowledgeBytesDeck | null>(() => loadSavedDeck());
  const [viewMode, setViewMode] = useState<'step' | 'all'>('step');
  const [activeIndex, setActiveIndex] = useState(0); // 0..bytes.length-1, or bytes.length for Putting It Together
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedMd, setCopiedMd] = useState(false);

  useEffect(() => {
    saveDeck(deck);
  }, [deck]);

  const handleLoadSample = (sampleId: string) => {
    const sample = SAMPLE_CODES.find((s) => s.id === sampleId);
    if (!sample) return;
    setCode(sample.code);
    setLanguage(sample.language);
    setContext(sample.context);
    setFocus('');
    setError(null);
  };

  const handleGenerate = async () => {
    if (!code.trim()) {
      setError('Paste a code snippet or file first.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/knowledge-bytes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          language,
          context,
          byteRange,
          difficulty,
          focus,
        }),
      });
      const data = (await response.json()) as Partial<KnowledgeBytesDeck> & { error?: string };
      if (!response.ok) {
        setError(data.error || 'Could not generate Knowledge Bytes.');
        return;
      }
      if (!Array.isArray(data.bytes) || data.bytes.length === 0) {
        setError('No Knowledge Bytes were returned. Please try again.');
        return;
      }
      setDeck({
        title: data.title || 'Knowledge Bytes',
        language: data.language || (language === 'auto' ? 'text' : language),
        bytes: data.bytes,
        puttingItTogether: data.puttingItTogether || '',
      });
      setActiveIndex(0);
    } catch {
      setError('Network error reaching the generator. Please check that the server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyPrompt = async () => {
    const prompt = buildModelAgnosticPrompt(code, {
      language,
      context,
      byteRange,
      difficulty,
      focus,
    });
    try {
      await navigator.clipboard.writeText(prompt);
      setCopiedPrompt(true);
      window.setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      setError('Clipboard permission denied.');
    }
  };

  const handleCopyMarkdown = async () => {
    if (!deck) return;
    try {
      await navigator.clipboard.writeText(formatKnowledgeBytesMarkdown(deck));
      setCopiedMd(true);
      window.setTimeout(() => setCopiedMd(false), 1800);
    } catch {
      setError('Clipboard permission denied.');
    }
  };

  const handleDownloadMarkdown = () => {
    if (!deck) return;
    const md = formatKnowledgeBytesMarkdown(deck);
    const slug =
      deck.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'knowledge-bytes';
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const totalSteps = deck ? deck.bytes.length + 1 : 0; // +1 for Putting It Together
  const isSummaryStep = deck ? activeIndex >= deck.bytes.length : false;
  const activeByte = deck && !isSummaryStep ? deck.bytes[activeIndex] : null;

  const jumpToByte = (num: number) => {
    if (!deck) return;
    const idx = deck.bytes.findIndex((b) => b.number === num);
    if (idx >= 0) {
      setViewMode('step');
      setActiveIndex(idx);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-8 px-5 py-8 sm:px-10 sm:py-10">
      {/* Archival Section Heading */}
      <section className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-border-heavy pb-5">
        <div>
          <p className="font-mono text-[0.72rem] font-bold uppercase tracking-[0.12em] text-accent">
            Code Breakdown Workbook
          </p>
          <h1 className="mt-1 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[1.1] text-ink">
            Knowledge Bytes
          </h1>
          <p className="mt-2 max-w-[65ch] text-[0.95rem] leading-[1.55] text-ink-dim">
            Paste any unfamiliar code file to break it into small, self-contained bytes you can read in under 45 seconds each — or copy the model-agnostic prompt for any LLM.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyPrompt}
          className="inline-flex h-[38px] items-center gap-2 border border-border-heavy bg-card px-4 font-mono text-[0.72rem] font-bold uppercase tracking-[0.06em] text-ink shadow-print-sm hover:bg-panel transition-colors whitespace-nowrap shrink-0"
        >
          {copiedPrompt ? (
            <>
              <Check className="h-3.5 w-3.5 text-ok-text" />
              Prompt Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Copy Prompt
            </>
          )}
        </button>
      </section>

      {/* Two-zone Workbench */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[440px_1fr] xl:grid-cols-[480px_1fr]">
        {/* Left: Input & Controls */}
        <section className="flex flex-col border-2 border-border-heavy bg-card shadow-print lg:self-start">
          <div className="flex items-center justify-between border-b-2 border-border-heavy bg-panel px-5 py-3">
            <span className="inline-flex items-center gap-2 font-mono text-[0.72rem] font-bold uppercase tracking-[0.08em] text-ink">
              <FileCode2 className="h-3.5 w-3.5 text-accent" />
              Source Document
            </span>
            <button
              type="button"
              onClick={() => {
                setCode('');
                setFocus('');
                setError(null);
              }}
              className="inline-flex items-center gap-1 font-mono text-[0.68rem] font-semibold uppercase text-ink-dim hover:text-accent transition-colors"
            >
              <Trash2 className="h-3 w-3" />
              Clear
            </button>
          </div>

          <div className="space-y-4 p-5">
            {/* Sample loaders */}
            <div>
              <p className="mb-2 font-mono text-[0.68rem] font-bold uppercase tracking-[0.06em] text-ink-faint">
                Load sample
              </p>
              <div className="flex flex-wrap gap-1.5">
                {SAMPLE_CODES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => handleLoadSample(sample.id)}
                    className="border border-border-heavy bg-bg px-2.5 py-1 font-mono text-[0.68rem] font-semibold text-ink hover:bg-panel transition-colors"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Code textarea */}
            <div>
              <div className="mb-1 flex items-center justify-between font-mono text-[0.68rem] text-ink-faint tabular-nums">
                <label htmlFor="kb-code-input" className="font-bold uppercase tracking-[0.06em]">
                  Code to break down
                </label>
                <span>{code.length.toLocaleString()} / 40,000</span>
              </div>
              <textarea
                id="kb-code-input"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                rows={11}
                spellCheck={false}
                placeholder="Paste a code file, query, hook, or function here..."
                className="w-full resize-y border-2 border-border-heavy bg-bg p-3.5 font-mono text-[0.78rem] leading-[1.55] text-ink caret-accent placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>

            {/* Language + Byte Count */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="kb-lang"
                  className="mb-1 block font-mono text-[0.68rem] font-bold uppercase tracking-[0.06em] text-ink-faint"
                >
                  Language
                </label>
                <select
                  id="kb-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full border border-border-heavy bg-bg px-2.5 py-2 font-mono text-[0.76rem] text-ink focus:outline-none focus:ring-2 focus:ring-accent/30"
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="kb-range"
                  className="mb-1 block font-mono text-[0.68rem] font-bold uppercase tracking-[0.06em] text-ink-faint"
                >
                  Target length
                </label>
                <select
                  id="kb-range"
                  value={byteRange}
                  onChange={(e) => setByteRange(e.target.value as ByteRange)}
                  className="w-full border border-border-heavy bg-bg px-2.5 py-2 font-mono text-[0.76rem] text-ink focus:outline-none focus:ring-2 focus:ring-accent/30"
                >
                  {BYTE_RANGES.map((r) => (
                    <option key={r} value={r}>
                      {r} bytes
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Reader level */}
            <div>
              <p className="mb-1.5 font-mono text-[0.68rem] font-bold uppercase tracking-[0.06em] text-ink-faint">
                Difficulty level
              </p>
              <div className="grid grid-cols-3 border border-border-heavy">
                {DIFFICULTY_OPTIONS.map((opt, idx) => {
                  const active = difficulty === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDifficulty(opt.value)}
                      title={opt.hint}
                      className={`px-2 py-2 font-mono text-[0.68rem] font-bold uppercase tracking-[0.04em] transition-colors ${
                        idx > 0 ? 'border-l border-border-heavy' : ''
                      } ${
                        active
                          ? 'bg-accent text-accent-ink'
                          : 'bg-bg text-ink-dim hover:bg-panel hover:text-ink'
                      }`}
                    >
                      {opt.value === 'experienced' ? 'Expert' : opt.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-[0.74rem] text-ink-faint">
                {DIFFICULTY_OPTIONS.find((d) => d.value === difficulty)?.hint}
              </p>
            </div>

            {/* Context & Focus */}
            <div>
              <label
                htmlFor="kb-context"
                className="mb-1 block font-mono text-[0.68rem] font-bold uppercase tracking-[0.06em] text-ink-faint"
              >
                Context note (optional)
              </label>
              <input
                id="kb-context"
                type="text"
                maxLength={240}
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder='e.g. "This is a React component" or "Checkout worker"'
                className="w-full border border-border-heavy bg-bg px-3 py-2 text-[0.84rem] text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>

            <div>
              <label
                htmlFor="kb-focus"
                className="mb-1 block font-mono text-[0.68rem] font-bold uppercase tracking-[0.06em] text-ink-faint"
              >
                Focus section (optional)
              </label>
              <input
                id="kb-focus"
                type="text"
                maxLength={200}
                value={focus}
                onChange={(e) => setFocus(e.target.value)}
                placeholder='e.g. "Only explain readJsonBody"'
                className="w-full border border-border-heavy bg-bg px-3 py-2 text-[0.84rem] text-ink placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-accent/30"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="border-2 border-accent bg-err-bg px-3.5 py-2.5 font-mono text-[0.74rem] text-err-ink"
              >
                {error}
              </div>
            )}

            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 border border-border-heavy bg-accent px-5 py-3 font-mono text-[0.76rem] font-bold uppercase tracking-[0.08em] text-accent-ink shadow-print-sm hover:bg-accent-hover disabled:opacity-60 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Breaking into bytes…
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Break Into Bytes
                </>
              )}
            </button>
          </div>
        </section>

        {/* Right: Progressive Bytes Output */}
        <section className="flex flex-col gap-5 min-w-0">
          {!deck ? (
            <div className="border-2 border-border-heavy bg-panel p-7 sm:p-10 shadow-print">
              <p className="font-mono text-[0.72rem] font-bold uppercase tracking-[0.1em] text-accent">
                How Knowledge Bytes Work
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-ink">
                Progressive understanding, never a wall of text
              </h2>
              <ol className="mt-6 space-y-3 border-t border-border-soft pt-5">
                {[
                  ['01', 'One responsibility per byte', 'Each card isolates one concept, query stage, or helper function.'],
                  ['02', 'Plain language before code', 'Start with everyday intent, inspect only the relevant snippet, then learn the mechanics.'],
                  ['03', 'Ordered from context to gotchas', 'Every byte notes what earlier byte it builds on so your mental model stacks cleanly.'],
                  ['04', 'Putting it together', 'Finish with a short synthesis connecting every byte back into the full file.'],
                ].map(([num, title, desc]) => (
                  <li key={num} className="flex items-start gap-3.5">
                    <span className="mt-0.5 inline-flex h-6 w-8 shrink-0 items-center justify-center border border-border-heavy bg-card font-mono text-[0.68rem] font-bold text-accent tabular-nums">
                      {num}
                    </span>
                    <div>
                      <p className="font-mono text-[0.78rem] font-bold text-ink">{title}</p>
                      <p className="text-[0.86rem] leading-[1.5] text-ink-dim">{desc}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-6 font-mono text-[0.72rem] text-ink-faint">
                Click <span className="font-bold text-ink">Break Into Bytes</span> to generate a sequence from the left panel.
              </p>
            </div>
          ) : (
            <>
              {/* Deck Header & Export Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-border-heavy bg-panel px-5 py-3.5 shadow-print-sm">
                <div className="min-w-0">
                  <p className="font-mono text-[0.68rem] font-bold uppercase tracking-[0.08em] text-accent">
                    {deck.bytes.length} bytes · {deck.language}
                  </p>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-ink truncate">
                    {deck.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="inline-flex border border-border-heavy bg-bg">
                    <button
                      type="button"
                      onClick={() => setViewMode('step')}
                      className={`px-3 py-1.5 font-mono text-[0.68rem] font-bold uppercase tracking-[0.05em] ${
                        viewMode === 'step'
                          ? 'bg-accent text-accent-ink'
                          : 'text-ink-dim hover:text-ink'
                      }`}
                    >
                      Step View
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('all')}
                      className={`border-l border-border-heavy px-3 py-1.5 font-mono text-[0.68rem] font-bold uppercase tracking-[0.05em] ${
                        viewMode === 'all'
                          ? 'bg-accent text-accent-ink'
                          : 'text-ink-dim hover:text-ink'
                      }`}
                    >
                      All Bytes
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyMarkdown}
                    className="inline-flex items-center gap-1.5 border border-border-heavy bg-card px-3 py-1.5 font-mono text-[0.68rem] font-bold uppercase tracking-[0.05em] text-ink hover:bg-bg transition-colors"
                  >
                    {copiedMd ? (
                      <>
                        <Check className="h-3 w-3 text-ok-text" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy .md
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadMarkdown}
                    className="inline-flex items-center gap-1.5 border border-border-heavy bg-card px-3 py-1.5 font-mono text-[0.68rem] font-bold uppercase tracking-[0.05em] text-ink hover:bg-bg transition-colors"
                  >
                    <Download className="h-3 w-3" />
                    Export
                  </button>
                </div>
              </div>

              {viewMode === 'step' ? (
                <>
                  {/* Step Index Bar */}
                  <div className="flex flex-wrap gap-1.5">
                    {deck.bytes.map((b, idx) => {
                      const active = activeIndex === idx;
                      return (
                        <button
                          key={b.number}
                          type="button"
                          onClick={() => setActiveIndex(idx)}
                          className={`border px-3 py-1.5 font-mono text-[0.7rem] font-bold uppercase tracking-[0.04em] tabular-nums transition-colors ${
                            active
                              ? 'border-border-heavy bg-accent text-accent-ink shadow-print-sm'
                              : 'border-border-heavy bg-card text-ink-dim hover:bg-panel hover:text-ink'
                          }`}
                        >
                          {String(b.number).padStart(2, '0')} · {b.title}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setActiveIndex(deck.bytes.length)}
                      className={`border px-3 py-1.5 font-mono text-[0.7rem] font-bold uppercase tracking-[0.04em] transition-colors ${
                        isSummaryStep
                          ? 'border-border-heavy bg-ink text-bg shadow-print-sm'
                          : 'border-border-heavy bg-card text-ink-dim hover:bg-panel hover:text-ink'
                      }`}
                    >
                      Putting It Together
                    </button>
                  </div>

                  {/* Active Byte or Synthesis */}
                  {activeByte ? (
                    <ByteCard
                      byte={activeByte}
                      language={deck.language}
                      onJumpToByte={jumpToByte}
                    />
                  ) : (
                    <article className="border-2 border-border-heavy bg-card shadow-print-sm">
                      <div className="border-b-2 border-border-heavy bg-ink px-5 py-3.5 text-bg">
                        <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.1em]">
                          Final Synthesis
                        </p>
                        <h3 className="mt-0.5 font-display text-xl font-bold">
                          Putting It Together
                        </h3>
                      </div>
                      <div className="p-6">
                        <p className="text-[0.98rem] leading-[1.7] text-ink">
                          {deck.puttingItTogether}
                        </p>
                      </div>
                    </article>
                  )}

                  {/* Step Prev/Next */}
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={activeIndex <= 0}
                      onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                      className="inline-flex items-center gap-2 border border-border-heavy bg-card px-4 py-2 font-mono text-[0.72rem] font-bold uppercase tracking-[0.06em] text-ink shadow-print-sm hover:bg-panel disabled:opacity-40 transition-colors"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Previous
                    </button>

                    <span className="font-mono text-[0.7rem] font-semibold uppercase text-ink-faint tabular-nums">
                      {isSummaryStep
                        ? 'Summary'
                        : `Byte ${activeIndex + 1} of ${deck.bytes.length}`}
                    </span>

                    <button
                      type="button"
                      disabled={activeIndex >= totalSteps - 1}
                      onClick={() => setActiveIndex((i) => Math.min(totalSteps - 1, i + 1))}
                      className="inline-flex items-center gap-2 border border-border-heavy bg-accent px-4 py-2 font-mono text-[0.72rem] font-bold uppercase tracking-[0.06em] text-accent-ink shadow-print-sm hover:bg-accent-hover disabled:opacity-40 transition-colors"
                    >
                      {activeIndex === deck.bytes.length - 1 ? 'Put Together' : 'Next Byte'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="space-y-6">
                  {deck.bytes.map((b) => (
                    <ByteCard
                      key={b.number}
                      byte={b}
                      language={deck.language}
                      onJumpToByte={jumpToByte}
                    />
                  ))}

                  <article className="border-2 border-border-heavy bg-card shadow-print-sm">
                    <div className="border-b-2 border-border-heavy bg-ink px-5 py-3.5 text-bg">
                      <p className="font-mono text-[0.7rem] font-bold uppercase tracking-[0.1em]">
                        Final Synthesis
                      </p>
                      <h3 className="mt-0.5 font-display text-xl font-bold">
                        Putting It Together
                      </h3>
                    </div>
                    <div className="p-6">
                      <p className="text-[0.98rem] leading-[1.7] text-ink">
                        {deck.puttingItTogether}
                      </p>
                    </div>
                  </article>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
