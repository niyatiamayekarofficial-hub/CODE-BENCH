import React, { useRef, forwardRef, useImperativeHandle } from 'react';
import type { CodeLanguage } from '../lib/types';

export interface CodeEditorHandle {
  insertAtCursor: (text: string) => void;
  focus: () => void;
}

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  onRun?: () => void;
  language: CodeLanguage;
  minHeight?: number;
  placeholder?: string;
  ariaLabel?: string;
}

const KEYWORDS: Record<CodeLanguage, Set<string>> = {
  sql: new Set([
    'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'AS', 'ORDER', 'BY', 'ASC', 'DESC',
    'LIMIT', 'OFFSET', 'DISTINCT', 'GROUP', 'HAVING', 'JOIN', 'INNER', 'LEFT', 'RIGHT',
    'ON', 'IN', 'BETWEEN', 'LIKE', 'IS', 'NULL', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
    'WITH', 'CREATE', 'TABLE', 'DROP', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET',
    'DELETE', 'PRIMARY', 'KEY', 'FOREIGN', 'REFERENCES', 'DEFAULT', 'INTEGER', 'TEXT', 'REAL',
  ]),
  nosql: new Set([
    'db', 'find', 'findOne', 'insertOne', 'insertMany', 'updateOne', 'updateMany',
    'deleteOne', 'deleteMany', 'aggregate', 'sort', 'limit', 'skip', 'project', 'count',
    'true', 'false', 'null', 'const', 'let', 'return',
  ]),
  python: new Set([
    'def', 'class', 'return', 'if', 'elif', 'else', 'for', 'in', 'not', 'and', 'or',
    'while', 'break', 'continue', 'pass', 'try', 'except', 'finally', 'raise',
    'True', 'False', 'None', 'lambda', 'with', 'as', 'import', 'from', 'self',
  ]),
  javascript: new Set([
    'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'of', 'in', 'while',
    'break', 'continue', 'try', 'catch', 'finally', 'throw', 'new', 'class', 'constructor',
    'this', 'async', 'await', 'true', 'false', 'null', 'undefined', 'require', 'export', 'import',
  ]),
};

const FUNCTIONS: Record<CodeLanguage, Set<string>> = {
  sql: new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'LOWER', 'UPPER', 'COALESCE']),
  nosql: new Set(['console', 'log']),
  python: new Set(['print', 'len', 'range', 'enumerate', 'zip', 'sum', 'min', 'max', 'abs', 'round', 'int', 'float', 'str', 'bool', 'list', 'set', 'sorted', 'map', 'filter', 'type', 'any', 'all']),
  javascript: new Set(['console', 'JSON', 'Promise', 'Object', 'Array', 'Math', 'Number', 'String', 'Error']),
};

interface Token {
  text: string;
  className?: string;
}

function tokenize(code: string, lang: CodeLanguage): Token[] {
  const tokens: Token[] = [];
  const kws = KEYWORDS[lang];
  const fns = FUNCTIONS[lang];
  let i = 0;

  while (i < code.length) {
    // Comments
    if (lang === 'sql' && code[i] === '-' && code[i + 1] === '-') {
      let end = code.indexOf('\n', i);
      if (end === -1) end = code.length;
      tokens.push({ text: code.slice(i, end), className: 'sql-cmt' });
      i = end;
      continue;
    }
    if (lang === 'python' && code[i] === '#') {
      let end = code.indexOf('\n', i);
      if (end === -1) end = code.length;
      tokens.push({ text: code.slice(i, end), className: 'sql-cmt' });
      i = end;
      continue;
    }
    if ((lang === 'javascript' || lang === 'nosql') && code[i] === '/' && code[i + 1] === '/') {
      let end = code.indexOf('\n', i);
      if (end === -1) end = code.length;
      tokens.push({ text: code.slice(i, end), className: 'sql-cmt' });
      i = end;
      continue;
    }

    // Strings (', ", and ` for JS)
    if (
      code[i] === "'" ||
      code[i] === '"' ||
      ((lang === 'javascript' || lang === 'nosql') && code[i] === '`')
    ) {
      const q = code[i];
      let j = i + 1;
      while (j < code.length) {
        if (code[j] === '\\') {
          j += 2;
          continue;
        }
        if (code[j] === q) {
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

    // MongoDB $ operators
    if (lang === 'nosql' && code[i] === '$' && /[a-z]/i.test(code[i + 1] || '')) {
      let j = i + 1;
      while (j < code.length && /[A-Za-z0-9_]/.test(code[j])) j++;
      tokens.push({ text: code.slice(i, j), className: 'sql-fn' });
      i = j;
      continue;
    }

    // Identifiers
    if (/[A-Za-z_]/.test(code[i])) {
      let j = i;
      while (j < code.length && /[A-Za-z0-9_]/.test(code[j])) j++;
      const word = code.slice(i, j);
      const cmp = lang === 'sql' ? word.toUpperCase() : word;
      if (kws.has(cmp)) {
        tokens.push({ text: word, className: 'sql-kw' });
      } else if (fns.has(cmp)) {
        tokens.push({ text: word, className: 'sql-fn' });
      } else {
        tokens.push({ text: word });
      }
      i = j;
      continue;
    }

    tokens.push({ text: code[i] });
    i++;
  }

  return tokens;
}

export const CodeEditor = forwardRef<CodeEditorHandle, CodeEditorProps>(function CodeEditor(
  {
    value,
    onChange,
    onRun,
    language,
    minHeight = 180,
    placeholder = 'Write your code here...',
    ariaLabel = 'Code editor',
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
      const indent = language === 'python' ? '    ' : '  ';
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = value.slice(0, start) + indent + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        el.setSelectionRange(start + indent.length, start + indent.length);
      });
    }
  };

  const lineCount = Math.max(value.split('\n').length, 1);
  const tokens = tokenize(value, language);

  return (
    <div
      className="relative flex w-full overflow-hidden border-2 border-border-heavy bg-card shadow-print-sm focus-within:ring-2 focus-within:ring-accent/30 transition-shadow duration-150"
      style={{ minHeight }}
    >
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
