import React, { useRef, forwardRef, useImperativeHandle } from 'react';

export interface SqlEditorHandle {
  insertAtCursor: (text: string) => void;
  focus: () => void;
}

interface SqlEditorProps {
  value: string;
  onChange: (value: string) => void;
  onRun?: () => void;
  minHeight?: number;
  placeholder?: string;
  ariaLabel?: string;
}

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'AS', 'ORDER', 'BY', 'ASC', 'DESC',
  'LIMIT', 'OFFSET', 'DISTINCT', 'GROUP', 'HAVING', 'JOIN', 'INNER', 'LEFT', 'RIGHT',
  'FULL', 'OUTER', 'CROSS', 'ON', 'IN', 'BETWEEN', 'LIKE', 'IS', 'NULL', 'CASE',
  'WHEN', 'THEN', 'ELSE', 'END', 'WITH', 'UNION', 'ALL', 'EXISTS', 'CREATE', 'TABLE',
  'DROP', 'ALTER', 'ADD', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE',
  'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES', 'DEFAULT', 'INTEGER', 'TEXT', 'REAL',
  'BLOB', 'PRAGMA', 'IF',
]);

const SQL_FUNCTIONS = new Set([
  'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'LOWER', 'UPPER', 'LENGTH',
  'COALESCE', 'SUBSTR', 'TRIM', 'DATE', 'STRFTIME', 'ABS', 'CAST',
]);

interface Token {
  text: string;
  className?: string;
}

function tokenizeSql(code: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < code.length) {
    // Line comment --
    if (code[i] === '-' && code[i + 1] === '-') {
      let end = code.indexOf('\n', i);
      if (end === -1) end = code.length;
      tokens.push({ text: code.slice(i, end), className: 'sql-cmt' });
      i = end;
      continue;
    }

    // Single-quoted string
    if (code[i] === "'") {
      let j = i + 1;
      while (j < code.length) {
        if (code[j] === "'") {
          if (code[j + 1] === "'") {
            j += 2;
            continue;
          }
          j++;
          break;
        }
        j++;
      }
      tokens.push({ text: code.slice(i, j), className: 'sql-str' });
      i = j;
      continue;
    }

    // Numbers
    if (/[0-9]/.test(code[i]) && (i === 0 || !/[A-Za-z_]/.test(code[i - 1]))) {
      let j = i;
      while (j < code.length && /[0-9.]/.test(code[j])) j++;
      tokens.push({ text: code.slice(i, j), className: 'sql-num' });
      i = j;
      continue;
    }

    // Identifiers / keywords / functions
    if (/[A-Za-z_]/.test(code[i])) {
      let j = i;
      while (j < code.length && /[A-Za-z0-9_]/.test(code[j])) j++;
      const word = code.slice(i, j);
      const upper = word.toUpperCase();
      if (SQL_KEYWORDS.has(upper)) {
        tokens.push({ text: word, className: 'sql-kw' });
      } else if (SQL_FUNCTIONS.has(upper) && code[j] === '(') {
        tokens.push({ text: word, className: 'sql-fn' });
      } else {
        tokens.push({ text: word });
      }
      i = j;
      continue;
    }

    // Punctuation & whitespace
    tokens.push({ text: code[i] });
    i++;
  }

  return tokens;
}

export const SqlEditor = forwardRef<SqlEditorHandle, SqlEditorProps>(function SqlEditor(
  {
    value,
    onChange,
    onRun,
    minHeight = 168,
    placeholder = 'SELECT * FROM books;',
    ariaLabel = 'SQL query editor',
  },
  ref
) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    insertAtCursor: (text: string) => {
      const el = textareaRef.current;
      if (!el) {
        onChange(value + text);
        return;
      }
      const start = el.selectionStart ?? value.length;
      const end = el.selectionEnd ?? value.length;
      const next = value.slice(0, start) + text + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + text.length, start + text.length);
      });
    },
    focus: () => textareaRef.current?.focus(),
  }));

  const handleScroll = () => {
    const el = textareaRef.current;
    if (!el) return;
    if (preRef.current) {
      preRef.current.scrollTop = el.scrollTop;
      preRef.current.scrollLeft = el.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = el.scrollTop;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      onRun?.();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = value.slice(0, start) + '  ' + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        el.setSelectionRange(start + 2, start + 2);
      });
    }
  };

  const lineCount = Math.max(value.split('\n').length, 1);
  const tokens = tokenizeSql(value);

  return (
    <div
      className="relative flex w-full overflow-hidden border-2 border-border-heavy bg-card shadow-print-sm focus-within:ring-2 focus-within:ring-accent/30 transition-shadow duration-150"
      style={{ minHeight }}
    >
      {/* Line number gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="select-none overflow-hidden border-r border-border-soft bg-panel px-3 py-3.5 text-right font-mono text-[13px] leading-[1.65] text-ink-dim tabular-nums shrink-0"
        style={{ minWidth: 44 }}
      >
        {Array.from({ length: lineCount }, (_, idx) => (
          <div key={idx}>{idx + 1}</div>
        ))}
      </div>

      {/* Layered code display + transparent textarea */}
      <div className="relative flex-1 overflow-hidden">
        <pre
          ref={preRef}
          aria-hidden="true"
          className="pointer-events-none m-0 h-full w-full overflow-hidden whitespace-pre p-3.5 font-mono text-[13.5px] leading-[1.65] text-ink"
        >
          {tokens.map((tok, idx) =>
            tok.className ? (
              <span key={idx} className={tok.className}>
                {tok.text}
              </span>
            ) : (
              <React.Fragment key={idx}>{tok.text}</React.Fragment>
            )
          )}
          {value.endsWith('\n') ? ' ' : ''}
        </pre>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label={ariaLabel}
          placeholder={placeholder}
          className="absolute inset-0 h-full w-full resize-none overflow-auto whitespace-pre bg-transparent p-3.5 font-mono text-[13.5px] leading-[1.65] text-transparent caret-accent placeholder:text-ink-faint focus:outline-none"
        />
      </div>
    </div>
  );
});
